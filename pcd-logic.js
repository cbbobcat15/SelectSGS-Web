// PC / PF / PH (product cooler, down blast, penthouse) selection rules that do not touch the page: capacity factors by suction
// temperature, which combinations may be ordered, option visibility and the model number. Data comes from the files written by
// tools/build-pcd-data.py; the rules below follow how the desktop program used that data.
(function () {
    const defrostTypes = {
        A: "AIR", HGC: "HOT_GAS_COIL", HGS: "HOT_GAS_UNIT", HGP: "HOT_GAS_UNIT", HTS: "HOT_GAS_UNIT", HTP: "HOT_GAS_UNIT",
        WD: "WATER", ED: "ELECTRIC", EDL: "ELECTRIC"
    };
    const refrigerantCodes = { R717: "A", R404A: "S", R22: "V", R507: "P" };
    const materialCodes = { AL: "A", SS: "B", CU: "C", HDG: "S" };
    const materialNames = { A: "ALUMINUM", B: "STAINLESS_ST", C: "COPPER", S: "STEEL" };
    const feedTypes = { RB: "REC", RT: "REC", FL: "REC", DX: "DX" };
    const tubeLabels = { C: "5/8\"", D: "3/4\"", E: "1\"" };

    // Capacity factor (table A) for the suction temperature band that contains the coil temperature, the coil material,
    // refrigerant type (R717 or the halocarbons), feed type (recirculated/flooded or DX) and cooling rows deep.
    // Bands are [minimum, maximum): a coil temperature on a boundary uses the warmer band, and the top band includes its maximum.
    function getCapacityFactor(factors, { material, refrigerant, refrigerantFeed, rowsDeep, coilTemperature }) {
        const refrigerantType = refrigerant === "R717" ? "R717" : "FREONS";
        const bands = factors?.bands?.[`${materialNames[material]}|${refrigerantType}|${feedTypes[refrigerantFeed]}`];
        const column = factors?.rowDepths?.indexOf(rowsDeep);
        if (!bands || column === undefined || column < 0 || !Number.isFinite(coilTemperature)) return undefined;
        const top = bands[bands.length - 1];
        const band = bands.find(([minimum, maximum]) => coilTemperature >= minimum && coilTemperature < maximum) ??
            (coilTemperature === top[1] ? top : undefined);
        const factor = band?.[2 + column];
        return Number.isFinite(factor) ? factor : undefined;
    }

    // Allowed combinations, indexed once per arrangement: "model|material|refrigerant|rows|reheat|feed|defrost type|minimum room temp".
    // Returns the minimum room temperature (null when there is none), or undefined when the combination cannot be ordered.
    function createAllowedIndex(allowed) {
        const index = new Map();
        for (const entry of allowed) {
            const parts = entry.split("|");
            index.set(parts.slice(0, 7).join("|"), parts[7] === "" ? null : Number(parts[7]));
        }
        return index;
    }

    function getMinimumRoomTemperature(index, { model, material, refrigerant, rowsDeep, reheatCode, refrigerantFeed, defrostType }) {
        return index.get([model, material, refrigerantCodes[refrigerant], rowsDeep, reheatCode || "NON", refrigerantFeed,
            defrostTypes[defrostType]].join("|"));
    }

    // The old price table hides an option when its filter matches the unit. EQ_n hides it when a field equals one of n values;
    // NOT_EQ_n hides it when the field equals none of them; the *_BOTH and EQ_THREE methods test two field/value pairs. A filter
    // on a field that is not part of the unit (a drain pan or coating choice made elsewhere) is decided by `selection`, and
    // is ignored when that choice is unknown.
    function optionIsHidden(filter, configuration) {
        const [method, field1, value1, value2, value3] = filter;
        if (!method) return false;
        const known = field => field in configuration && configuration[field] !== undefined;
        const count = Number(/_(\d)$/.exec(method)?.[1]);
        if (count) {
            if (!known(field1)) return false;
            const matches = [value1, value2, value3].slice(0, count).includes(configuration[field1]);
            return method.startsWith("NOT_") ? !matches : matches;
        }
        // value1 is the first value, value2 the second field and value3 its value for the two-pair methods.
        const pairs = [[field1, value1], [value2, value3]];
        if (method === "EQ_BOTH" || method === "EQ_THREE") {
            return pairs.some(([field, value]) => known(field) && configuration[field] === value);
        }
        if (method === "NOT_EQ_BOTH") {
            return pairs.some(([field, value]) => known(field) && configuration[field] !== value);
        }
        return false;
    }

    // Pan choices (sequence 1000-1016) are one required line on the quote; heat tape needs a cover on the selected pan.
    const isPanOptionSeq = seq => seq >= 1000 && seq < 2000;
    const isPanOptionId = id => isPanOptionSeq(Number(String(id).split(":")[0]));

    function getPanSelection(panCode) {
        if (!panCode) return {};
        return {
            PanWidth_OPT: panCode.startsWith("FCPan") ? "FC" : "Std",
            PanCover_OPT: panCode.includes("NoCover") ? "NoCover" : "Cover",
            PanCoverMaterial_OPT: panCode.includes("_Galv") ? "Galv" : panCode.includes("_SS") ? "SS" : ""
        };
    }

    // Options offered for a unit: those with a price whose filter does not hide them, plus the reheat options that match the
    // selected reheat. `panCode` is the code of the drain pan currently selected on the quote, if any.
    function getOptions(pricing, unit, panCode) {
        const price = pricing?.models?.[unit.priceModel];
        if (!price) return [];
        const configuration = {
            DEFROST_CODE: unit.defrostType,
            DEFROST_TYPE: defrostTypes[unit.defrostType],
            REFG_FEED_CODE: unit.refrigerantFeed,
            COIL_MATL_CODE: materialCodes[unit.coilMaterial],
            FAN_HP: String(unit.fanHp),
            FAN_SPEED: String(unit.fanRpm),
            ...getPanSelection(panCode)
        };
        const options = [];
        pricing.optionDefinitions.forEach((definition, index) => {
            const amount = price.options[index];
            if (amount === null || amount === undefined) return;
            const isPan = isPanOptionSeq(definition.seq);
            // Pan options can be $0 (included in the unit price); everything else needs a price.
            if (!amount && !isPan) return;
            if (optionIsHidden(definition.filter, configuration)) return;
            const [requiredField, requiredValue] = definition.requires ?? [];
            if (requiredField === "REHEAT_CODE" && unit.reheatCoil !== requiredValue) return;
            // Electric reheat is its own option; sequence 17 repeats the hot gas headers listed as sequence 801.
            if (definition.seq === 16 && unit.reheatCoil !== "ERH") return;
            if (definition.seq === 17) return;
            options.push({
                id: `${definition.seq}:${definition.code}`,
                seq: definition.seq,
                label: definition.label,
                price: amount,
                uom: "per Unit",
                pan: isPan
            });
        });
        return options.sort((a, b) => a.seq - b.seq);
    }

    // PC/PF/PH model number: <family><tube><material><fans><speed letter>-<face area><rows>-<FPI>-<fan HP>-<feed><refrigerant>-<defrost>
    // [-<reheat>], e.g. PCDA4H-406-4-3-RBA-HGS (face area 40, 6 rows deep, 4 FPI). A, HGC and ED become IA, IHGC and IED when the
    // selected drain pan has an insulated cover.
    function getModelNumber(unit, panCode) {
        const refrigerantCode = refrigerantCodes[unit.refrigerant ?? "R717"];
        const speedLetter = { 870: "S", 1160: "L", 1750: "H" }[unit.fanRpm];
        const [prefix, suffix] = String(unit.priceModel ?? "").split("-");
        if (!prefix || !suffix || !refrigerantCode || !speedLetter || !unit.refrigerantFeed || !unit.defrostType) return "Unavailable";
        const insulated = Boolean(panCode) && !panCode.includes("NoCover");
        const defrostCode = { A: insulated ? "IA" : "A", HGC: insulated ? "IHGC" : "HGC", ED: insulated ? "IED" : "ED" }[unit.defrostType] ??
            unit.defrostType;
        const reheat = unit.reheatCoil ? `-${unit.reheatCoil}` : "";
        // The price model ends in <face area><rows deep><FPI>; the model number shows the FPI as its own segment.
        const faceAndRows = suffix.slice(0, -1);
        const fpi = suffix.slice(-1);
        return `${prefix}${speedLetter}-${faceAndRows}-${fpi}-${unit.fanHp}-${unit.refrigerantFeed}${refrigerantCode}-${defrostCode}${reheat}`;
    }

    window.selectSgsPcd = {
        defrostTypes, refrigerantCodes, materialCodes, tubeLabels,
        getCapacityFactor, createAllowedIndex, getMinimumRoomTemperature, optionIsHidden,
        isPanOptionId, getPanSelection, getOptions, getModelNumber
    };
})();
