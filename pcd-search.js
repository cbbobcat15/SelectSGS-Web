// PC / PF / PH evaporator search on the Unit Selection page. The rating and price files are large (one pair per arrangement), so
// only the arrangement being searched is loaded. Calculation rules live in pcd-logic.js; this file reads the form, applies them
// and fills the shared results table. It uses the page's own helpers (resultsTables, getResultTonnage, ...) at call time.
(function () {
    "use strict";

    const byId = id => document.getElementById(id);
    const logic = window.selectSgsPcd;
    const controls = {
        arrangement: byId("pcd-arrangement"),
        refrigerant: byId("pcd-refrigerant"),
        material: byId("pcd-coil-material"),
        defrost: byId("pcd-defrost-type"),
        feed: byId("pcd-refrigerant-feed"),
        reheat: byId("pcd-reheat-coil"),
        esp: byId("pcd-esp"),
        voltage: byId("pcd-voltage"),
        under: byId("pcd-capacity-under"),
        over: byId("pcd-capacity-over"),
        fpi: byId("pcd-fpi-filter"),
        rows: byId("pcd-rows-filter"),
        tube: byId("pcd-tube-filter"),
        rpm: byId("pcd-rpm-filter")
    };
    const status = byId("pcd-results-status");
    const maximumFaceVelocity = 630;
    const prepared = {};
    const loading = {};

    function loadScript(source) {
        return new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = source;
            script.onload = resolve;
            script.onerror = () => reject(new Error(`Could not load ${source}`));
            document.head.append(script);
        });
    }

    // Loads and indexes the ratings and prices of one arrangement (PC, PF or PH) the first time it is searched.
    function prepare(arrangement) {
        if (prepared[arrangement]) return Promise.resolve(prepared[arrangement]);
        loading[arrangement] ??= (async () => {
            const sources = byId("pcd-data-sources").dataset;
            const key = arrangement.toLowerCase();
            await Promise.all([loadScript(sources[`${key}Ratings`]), loadScript(sources[`${key}Pricing`])]);
            const ratings = window.selectSgsPcdRatings?.[arrangement];
            const pricing = window.selectSgsPcdPricing?.[arrangement];
            if (!ratings || !pricing) throw new Error(`${arrangement} data did not load`);
            const coils = ratings.coils.map(row => Object.fromEntries(ratings.coilColumns.map((name, index) => [name, row[index]])));
            prepared[arrangement] = { ratings, pricing, coils, allowed: logic.createAllowedIndex(ratings.allowed) };
            return prepared[arrangement];
        })();
        return loading[arrangement];
    }

    // Copper tube cannot be used with ammonia and steel coils have no electric defrost.
    function syncOptions() {
        const refrigerant = controls.refrigerant.value;
        for (const option of controls.material.options) {
            if (!option.dataset.pcdNotRefrigerants) continue;
            const blocked = option.dataset.pcdNotRefrigerants.split(" ").includes(refrigerant);
            option.hidden = blocked;
            option.disabled = blocked;
        }
        if (controls.material.selectedOptions[0]?.disabled) controls.material.value = "";
        const steel = controls.material.value === "HDG";
        for (const option of controls.defrost.options) {
            if (option.value === "ED" || option.value === "EDL") option.disabled = steel;
        }
        if (controls.defrost.selectedOptions[0]?.disabled && controls.defrost.value) controls.defrost.value = "";
    }

    function getFormState() {
        return {
            arrangement: controls.arrangement.value,
            capacityUnder: Number(controls.under.value),
            capacityOver: Number(controls.over.value),
            fpiFilter: controls.fpi.value,
            rowsFilter: controls.rows.value,
            tubeFilter: controls.tube.value,
            rpmFilter: controls.rpm.value
        };
    }

    async function find() {
        const table = resultsTables.pcd;
        table.units = [];
        table.selectedKey = null;
        addToQuoteButton.disabled = true;
        byId("pcd-results-rows").replaceChildren();
        const invalidDesignInput = btrDesignInputs.find(input => !input.checkValidity());
        if (invalidDesignInput) {
            invalidDesignInput.reportValidity();
            status.textContent = "Enter valid values for all four PC/PF/PH design inputs.";
            return;
        }
        if (!areBtrDesignInputsPopulated()) {
            status.textContent = "Enter Room Load and Target TD to search for PC/PF/PH units.";
            return;
        }
        const selections = [controls.arrangement, controls.refrigerant, controls.material, controls.defrost, controls.feed, controls.esp];
        const invalidSelection = selections.find(input => !input.checkValidity());
        if (invalidSelection) {
            invalidSelection.reportValidity();
            status.textContent = "Choose a PC/PF/PH arrangement, refrigerant, coil material, defrost type, refrigerant feed and ESP.";
            return;
        }
        const invalidFilter = [controls.under, controls.over].find(input => !input.checkValidity() || input.value.trim() === "");
        if (invalidFilter) {
            invalidFilter.reportValidity();
            status.textContent = "Enter valid capacity tolerance filters.";
            return;
        }

        const roomTemperature = Number(roomTemperatureInput.value);
        const targetTd = Number(targetTdInput.value);
        const targetCapacity = Number(roomLoadInput.value) * 12000 / targetTd / Number(numberOfEvaporatorsInput.value);
        if (!Number.isFinite(targetCapacity) || targetCapacity <= 0) {
            status.textContent = "Enter a Room Load and Target TD that produce a positive target capacity per coil.";
            return;
        }
        const coilTemperature = roomTemperature - targetTd;
        if (coilTemperature < -50 || coilTemperature > 60) {
            status.textContent = "PC/PF/PH capacity factors cover suction temperatures from -50°F to 60°F.";
            return;
        }
        const factors = window.selectSgsPcdCapacityFactors;
        const arrangement = controls.arrangement.value;
        status.textContent = `Loading ${arrangement} ratings and prices…`;
        let data;
        try {
            data = await prepare(arrangement);
        } catch (error) {
            status.textContent = `The ${arrangement} rating data could not be loaded. Refresh the page and try again.`;
            console.error("PC/PF/PH data could not be loaded.", error);
            return;
        }

        const refrigerant = controls.refrigerant.value;
        const coilMaterial = controls.material.value;
        const material = logic.materialCodes[coilMaterial];
        const refrigerantFeed = controls.feed.value;
        const defrostType = controls.defrost.value;
        const reheatCoil = controls.reheat.value;
        const reheatRows = reheatCoil === "HGR" || reheatCoil === "HBR" ? 1 : 0;
        const esp = Number(controls.esp.value);
        const { capacityUnder, capacityOver, fpiFilter, rowsFilter, tubeFilter, rpmFilter } = getFormState();
        const limitFaceVelocity = roomTemperature > 34;
        const motorVoltage = controls.voltage.value;
        const excluded = { roomTemperature: 0, faceVelocity: 0, noFactor: 0, motor: 0 };
        const factorCache = new Map();

        // Decide once per coil whether it can be ordered with this material, refrigerant, feed, defrost and reheat.
        const eligible = data.coils.map(coil => {
            if (coil.material !== material || coil.reheat !== reheatRows) return null;
            if (tubeFilter && coil.tube !== tubeFilter || rowsFilter && coil.rowsDeep !== Number(rowsFilter)) return null;
            if (fpiFilter && coil.finsPerInch !== Number(fpiFilter)) return null;
            const minimumRoomTemperature = logic.getMinimumRoomTemperature(data.allowed, {
                model: `${arrangement}${coil.tube}`, material, refrigerant, rowsDeep: coil.rowsDeep,
                reheatCode: reheatCoil, refrigerantFeed, defrostType
            });
            if (minimumRoomTemperature === undefined) return null;
            if (minimumRoomTemperature !== null && roomTemperature < minimumRoomTemperature) {
                excluded.roomTemperature++;
                return null;
            }
            const listPrice = data.pricing.models[coil.priceModel]?.base?.[defrostType];
            // Units that cannot be priced for the selected defrost type are not offered.
            if (!Number.isFinite(listPrice) || listPrice <= 0) return null;
            if (!factorCache.has(coil.rowsDeep)) {
                factorCache.set(coil.rowsDeep, logic.getCapacityFactor(factors, {
                    material, refrigerant, refrigerantFeed, rowsDeep: coil.rowsDeep, coilTemperature
                }));
            }
            const factor = factorCache.get(coil.rowsDeep);
            if (!Number.isFinite(factor)) {
                excluded.noFactor++;
                return null;
            }
            return { coil, listPrice, factor };
        });

        const columns = data.ratings.unitColumns;
        const [coilAt, espAt, rpmAt, hpAt, cfmAt, capacityAt, heightAt] =
            ["coil", "esp", "rpm", "hp", "cfm", "capacity", "heightIn"].map(name => columns.indexOf(name));
        const results = [];
        for (const row of data.ratings.units) {
            const match = eligible[row[coilAt]];
            if (!match || row[espAt] !== esp || rpmFilter && row[rpmAt] !== Number(rpmFilter)) continue;
            const { coil, listPrice, factor } = match;
            const airFlowCfm = row[cfmAt];
            const faceVelocity = airFlowCfm / coil.faceArea;
            if (limitFaceVelocity && faceVelocity > maximumFaceVelocity) {
                excluded.faceVelocity++;
                continue;
            }
            const coilCapacity = row[capacityAt] * factor;
            const capacityDifference = (coilCapacity - targetCapacity) / targetCapacity * 100;
            if (capacityDifference < capacityUnder || capacityDifference > capacityOver) continue;
            const fanHp = row[hpAt];
            const motor = logic.getMotor(arrangement, motorVoltage, fanHp, row[rpmAt]);
            if (!motor) {
                excluded.motor++;
                continue;
            }
            results.push({
                key: `${coil.priceModel}|${reheatRows}|${row[rpmAt]}|${fanHp}`,
                model: coil.priceModel,
                priceModel: coil.priceModel,
                arrangement,
                tube: coil.tube,
                fans: coil.fans,
                rowsDeep: coil.rowsDeep,
                finsPerInch: coil.finsPerInch,
                faceArea: coil.faceArea,
                faceVelocity,
                faceVelocityFpm: faceVelocity,
                airFlowCfm,
                fanHp,
                fanHpTotal: coil.fans * fanHp,
                fanHpLabel: `${coil.fans} x ${fanHp}`,
                fanRpm: row[rpmAt],
                motorVoltage,
                motorFlaPerFan: motor.amps,
                motorDescription: motor.description,
                motorWiring: motor.wiring,
                fanType: logic.fanType,
                fanDiameterIn: coil.fanDiameterIn,
                esp,
                coilMaterial,
                refrigerant,
                refrigerantFeed,
                defrostType,
                reheatCoil,
                listPrice,
                coilCapacity,
                ...getResultTonnage(coilCapacity, airFlowCfm),
                capacityCorrectionFactor: factor,
                appliedCapacityCorrections: [{ label: "Suction temperature, material, refrigerant, feed and rows deep", factor }],
                capacityDifference,
                coilRatingCondition: coilTemperature >= 25 ? "WET" : "Frosted",
                surfaceAreaSqFt: coil.surfaceAreaSqFt,
                coilVolumeFt3: coil.coilVolumeFt3,
                coilWeightLb: coil.coilWeightLb,
                edKw: coil.edKw,
                edlKw: coil.edlKw,
                dimensionsIn: [coil.lengthIn, coil.widthIn, row[heightAt]]
            });
        }

        table.units = results;
        table.render();
        const notes = [
            excluded.roomTemperature
                ? `${excluded.roomTemperature.toLocaleString()} coils were left out because this defrost type needs a higher room temperature (air defrost 36°F, hot gas coil only 33°F).` : "",
            excluded.faceVelocity ? `${excluded.faceVelocity.toLocaleString()} units were left out for a face velocity above ${maximumFaceVelocity} FPM.` : "",
            excluded.motor ? `${excluded.motor.toLocaleString()} units were left out because no ${motorVoltage} motor is available for their HP and speed.` : ""
        ].filter(Boolean);
        status.textContent = results.length
            ? notes.length ? `Note: ${notes.join(" ")}` : ""
            : `No ${arrangement} coils match the selected capacity range, combination and design conditions.${notes.length ? " " + notes.join(" ") : ""}`;
    }

    // Restores the form and the selected unit when a unit saved on the quote is opened for editing.
    async function restore(savedUnit) {
        controls.arrangement.value = savedUnit.arrangement ?? "PC";
        controls.refrigerant.value = savedUnit.refrigerant ?? "R717";
        syncOptions();
        controls.material.value = savedUnit.coilMaterial ?? "";
        syncOptions();
        controls.defrost.value = savedUnit.defrostType ?? "";
        controls.feed.value = savedUnit.refrigerantFeed ?? "";
        controls.reheat.value = savedUnit.reheatCoil ?? "";
        controls.esp.value = String(savedUnit.esp ?? 0);
        controls.voltage.value = savedUnit.motorVoltage ?? "460/3/60";
        controls.under.value = String(savedUnit.capacityUnder ?? -15);
        controls.over.value = String(savedUnit.capacityOver ?? 15);
        controls.fpi.value = savedUnit.fpiFilter ?? "";
        controls.rows.value = savedUnit.rowsFilter ?? "";
        controls.tube.value = savedUnit.tubeFilter ?? "";
        controls.rpm.value = savedUnit.rpmFilter ?? "";
        updateBtrSelectionVisibility();
        await find();
        if (resultsTables.pcd.units.some(unit => unit.key === savedUnit.key)) resultsTables.pcd.select(savedUnit.key);
    }

    window.selectSgsPcdSearch = { find, syncOptions, restore, getFormState };
    syncOptions();
})();
