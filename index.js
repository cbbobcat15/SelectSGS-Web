const projectForm = document.getElementById("project-form");
const projectFields = [...projectForm.elements].filter(element => element.name);
const formError = document.getElementById("form-error");
const projectTreeList = document.getElementById("project-tree-list");
const archivedProjectTreeList = document.getElementById("project-tree-archived-list");
const archivedProjectTreeSection = document.getElementById("project-tree-archived");
const archivedProjectTreeToggle = document.getElementById("project-tree-archive-toggle");
const projectTreeStatus = document.getElementById("project-tree-status");
const addToProjectTreeButton = document.getElementById("add-to-project-tree");
const newProjectButton = document.getElementById("new-project");
const moveProjectUpButton = document.getElementById("move-project-up");
const moveProjectDownButton = document.getElementById("move-project-down");
const archiveProjectButton = document.getElementById("archive-project");
const deleteProjectButton = document.getElementById("delete-project");
const unitList = document.getElementById("unit-list");
const unitRowsBody = document.getElementById("unit-rows-body");
const defaultUnitRowCount = 10;
const maxUnitRowCount = 100;
const unitRows = [];
const exportQuoteButton = document.getElementById("export-quote");
const lineItemActions = document.getElementById("line-item-actions");
const copyLineItemButton = document.getElementById("copy-line-item");
const editLineItemButton = document.getElementById("edit-line-item");
const deleteLineItemButton = document.getElementById("delete-line-item");
const optionsPanel = document.getElementById("options-panel");
const multiplierInput = document.getElementById("cost-multiplier");
const optionRows = document.getElementById("option-rows");
const drainPanOptionPanel = document.getElementById("drain-pan-option");
const drainPanRows = document.getElementById("drain-pan-row");
const writeInOptionPanel = document.getElementById("write-in-options");
const writeInOptionRows = document.getElementById("write-in-option-rows");
const optionLineCount = 10;
const btrSelectableOptionLineCount = 10;
const cfSelectableOptionLineCount = 10;
const dtSelectableOptionLineCount = 10;
const pcdSelectableOptionLineCount = 10;
const writeInOptionCount = 3;
const btrNoCoverOptionId = "btr-drain-pan-no-cover";
const btrInsulatedCoverOptionId = "btr-drain-pan-ss-cover";
const btrHygienicCoverOptionId = "btr-drain-pan-ss-welded-hygienic";
const stcStandardPanOptionId = "stc-drain-pan-standard";
const stcPanCoverOptionIds = ["Insulated_Pan_Cover", "SS_Pan_Cover"];
const cfStandardPanOptionId = "cf-drain-pan-standard";
const cfPanCoverOptionIds = ["CF_Ins_Pan_Cover_MG", "CF_Ins_Pan_Cover_SS", "CF_SS_Pan_Cover"];
const cfInsulatedPanOptionIds = ["CF_Ins_Pan_Cover_MG", "CF_Ins_Pan_Cover_SS"];
const dtStandardPanOptionId = "dt-drain-pan-standard";
const dtPanCoverOptionIds = ["DT_Pan_SS_Ins_Cover", "DT_Pan_SS_Ins_Cover_HG", "DT_Pan_SS_Ins_Cover_EDL", "DT_Pan_Hygienic_IA", "DT_Pan_Hygienic_HG", "DT_Pan_Hygienic_EDL"];
const dtInsulatedPanOptionIds = ["DT_Pan_SS_Ins_Cover", "DT_Pan_Hygienic_IA"];
const hdgOptionId = "Internal_HDG_Plt";
const legacyHdgOptionId = "hdg-internal-service-platform";
const productPrices = window.selectSgsProductPricing?.models ?? {};
const deselectOptionValue = "__deselect__";
let quotedUnits = {};
const requestedUnitNumber = Number(new URLSearchParams(window.location.search).get("unit"));
let activeUnitNumber = Number.isInteger(requestedUnitNumber) && requestedUnitNumber >= 1 && requestedUnitNumber <= maxUnitRowCount
    ? requestedUnitNumber
    : null;
let costMultiplier = 0.35;
let activeProjectId = null;
let projectTreeProjects = [];

function formatCurrency(value) {
    return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(value);
}

function getBtrFanSpecifications(unit) {
    const digits = unit.model?.match(/^BTR-(\d+)$/)?.[1];
    if (!digits) return null;
    const series = digits.length === 2 ? `${digits[0]}0` : digits.slice(0, 2);
    if (["20", "30", "40", "50"].includes(series)) return { diameterIn: 18, speedRpm: 1100 };
    if (["11", "21", "31", "41"].includes(series)) return { diameterIn: 30, speedRpm: 1140 };
    return null;
}

function getBtrPhysicalModel(unit) {
    if (unit.reheatCoil !== "HGR") return unit.model;
    if (unit.reheatModel) return unit.reheatModel;
    const digits = unit.model?.match(/^BTR-(\d+)$/)?.[1];
    if (!digits) return null;
    return `BTR-${digits.slice(0, -1)}${Number(digits.slice(-1)) + 2}`;
}

function getBtrAirUnitModelNumber(unit) {
    const materialCode = { "AL/AL": "A", "CU/AL": "C", "SS/AL": "B" }[unit.coilMaterial];
    const refrigerantCode = { R717: "A" }[unit.refrigerant];
    const panOptionId = unit.options?.find(option => isBtrDrainPanOptionId(option.optionId))?.optionId;
    const insulatedCoverSelected = panOptionId === btrInsulatedCoverOptionId ||
        panOptionId === btrHygienicCoverOptionId;
    const defrostCode = {
        A: insulatedCoverSelected ? "IA" : "A",
        HGC: insulatedCoverSelected ? "IHGC" : "HGC",
        HTS: "HTS",
        HGS: "HGP",
        WD: insulatedCoverSelected ? "IWD" : "WD"
    }[unit.defrostType];
    const coilModelDigits = unit.model?.match(/^BTR-(\d+)$/)?.[1];
    if (!materialCode || !refrigerantCode || !defrostCode || !coilModelDigits || !unit.refrigerantFeed) {
        return "Unavailable";
    }

    const reheatModelDigits = unit.reheatCoil === "HGR" ? `${coilModelDigits.slice(0, -1)}${Number(coilModelDigits.slice(-1))}/2` : coilModelDigits;
    return `BTRD${materialCode}${reheatModelDigits}-${unit.refrigerantFeed}${refrigerantCode}-${defrostCode}${unit.reheatCoil === "HGR" ? "-HGR" : ""}`;
}

// STC model number: <results-table model with coil material>-<feed><refrigerant>-<defrost method>,
// e.g. STC4-43-BB with SS coil, Recirculated, R717, HGC and an insulated pan -> STC4B-43-BB-RBA-IHGC.
function getStcModelNumber(unit) {
    const materialCode = { AL: "A", SS: "B", CU: "C", HDG: "S" }[unit.coilMaterial];
    const feedCode = { RECIRC: "RB", RECIRC_FLOODED: "RB", FLOODED: "FL", DX: "DX" }[unit.refrigerantFeed];
    const refrigerantCode = { R717: "A" }[unit.refrigerant ?? "R717"];
    const modelMatch = /^STC(\d+)-(.+)$/.exec(unit.model ?? "");
    const panOptionId = unit.options?.find(option => isStcDrainPanOptionId(option.optionId))?.optionId;
    const insulatedPanSelected = stcPanCoverOptionIds.includes(panOptionId);
    const defrostCode = {
        A: insulatedPanSelected ? "IA" : "A",
        HGC: insulatedPanSelected ? "IHGC" : "HGC",
        HTS: "HTS"
    }[unit.defrostType];
    if (!materialCode || !feedCode || !refrigerantCode || !modelMatch || !defrostCode) return "Unavailable";
    return `STC${modelMatch[1]}${materialCode}-${modelMatch[2]}-${feedCode}${refrigerantCode}-${defrostCode}`;
}

// CF and FL model number (FL uses the same pattern with an FL prefix): CF<tube><material><fans><fan size>-<face area><rows>-<FPI>-<motor HP>-<feed><refrigerant>-<defrost>,
// e.g. CFDA2A-6410-3-5-RBA-HGS. A, HGC and ED become IA, IHGC and IED when an insulated pan cover
// is selected; an Electrofin or Heresite coating adds -EF or -HC.
// CF and FL evaporators share the same quote handling (ratings differ, pricing sheets have the same layout).
function isCfFamily(unit) {
    return unit?.productLine === "CF" || unit?.productLine === "FL";
}

function getCfBaseModelNumber(unit) {
    const materialCode = { AL: "A", SS: "B", CU: "C", HDG: "S" }[unit.coilMaterial];
    const refrigerantCode = { R717: "A" }[unit.refrigerant ?? "R717"];
    const modelMatch = /^([1-4])([A-H])-(\d+)$/.exec(unit.model ?? "");
    if (!materialCode || !refrigerantCode || !modelMatch || !unit.refrigerantFeed || !unit.defrostType) return "Unavailable";
    const selectedIds = (unit.options ?? []).map(option => option.optionId);
    const insulatedPanSelected = selectedIds.some(id => cfInsulatedPanOptionIds.includes(id));
    const defrostCode = {
        A: insulatedPanSelected ? "IA" : "A",
        HGC: insulatedPanSelected ? "IHGC" : "HGC",
        ED: insulatedPanSelected ? "IED" : "ED"
    }[unit.defrostType] ?? unit.defrostType;
    const coating = selectedIds.includes("CF_Electrofin") ? "-EF" : selectedIds.includes("CF_Heresite") ? "-HC" : "";
    const rowsAndFpi = `${unit.faceArea}${unit.rowsDeep}-${unit.finsPerInch}-${getEffectiveFanHp(unit)}`;
    return `${unit.productLine}${unit.tube}${materialCode}${unit.fans}${unit.fanSize}-${rowsAndFpi}-${unit.refrigerantFeed}${refrigerantCode}-${defrostCode}${coating}`;
}

// DT/DTX model number: <DT|DTX|BT|BTX>D<material><fans>-<capacity>-<feed><refrigerant>-<defrost><reheat><coating>,
// e.g. DTDS1-185-RBA-HGS or DTXDA3-881-DXA-IA-ERH-EF. A, HGC and ED become IA, IHGC and IED when an insulated pan
// cover is selected.
function isDtUnit(unit) {
    return unit?.productLine === "DT";
}

function getDtBaseModelNumber(unit) {
    const materialCode = { AL: "A", SS: "B", CU: "C", HDG: "S" }[unit.coilMaterial];
    const refrigerantCode = { R717: "A", R22: "V", R404A: "S", R507: "P" }[unit.refrigerant ?? "R717"];
    const digits = /^(DTX?)-\d-(\d+)$/.exec(unit.model ?? "")?.[2];
    if (!materialCode || !refrigerantCode || !digits || !unit.refrigerantFeed || !unit.defrostType) return "Unavailable";
    const selectedIds = (unit.options ?? []).map(option => option.optionId);
    const insulatedPanSelected = selectedIds.some(id => dtInsulatedPanOptionIds.includes(id));
    const defrostCode = {
        A: insulatedPanSelected ? "IA" : "A",
        HGC: insulatedPanSelected ? "IHGC" : "HGC",
        ED: insulatedPanSelected ? "IED" : "ED"
    }[unit.defrostType] ?? unit.defrostType;
    const reheat = selectedIds.includes("DT_Electric_Reheat") ? "-ERH" : unit.reheatCoil === "HGR" ? "-HGR" : "";
    const coating = selectedIds.includes("DT_Electrofin") ? "-EF"
        : selectedIds.includes("DT_Heresite") ? "-HC"
        : selectedIds.includes("DT_Gold_Epoxy_Fins") ? "-GF" : "";
    const series = unit.series === "DTX" ? "DTX" : "DT";
    return `${series}${unit.tube === "C" ? "C" : "D"}${materialCode}${unit.fans}-${digits}-${unit.refrigerantFeed}${refrigerantCode}-${defrostCode}${reheat}${coating}`;
}

// DT/DTX, PC/PF/PH, CF and FL evaporators are ordered as right hand (-RH) and left hand (-LH) units. The RH and LH counts
// always add up to the number of evaporators; RH is the default.
function getHandCounts(unit) {
    if (!isDtUnit(unit) && !isCfFamily(unit) && !isPcdUnit(unit)) return null;
    const total = Math.max(1, Math.floor(Number(unit.numberOfEvaporators)) || 1);
    const lh = Math.min(total, Math.max(0, Math.floor(Number(unit.lhCount)) || 0));
    return { total, rh: total - lh, lh };
}

// One entry per hand that has units: [{ hand: "RH", quantity, model }]
function getHandModelNumbers(unit, baseModelNumber) {
    const counts = getHandCounts(unit);
    if (!counts) return [];
    return [["RH", counts.rh], ["LH", counts.lh]]
        .filter(([, quantity]) => quantity > 0)
        .map(([hand, quantity]) => ({
            hand,
            quantity,
            model: baseModelNumber === "Unavailable" ? baseModelNumber : `${baseModelNumber}-${hand}`
        }));
}

function getHandModelNumberText(unit, baseModelNumber) {
    return getHandModelNumbers(unit, baseModelNumber).map(line => line.model).join(" / ");
}

function getCfModelNumber(unit) {
    return getHandModelNumberText(unit, getCfBaseModelNumber(unit));
}

function getDtModelNumber(unit) {
    return getHandModelNumberText(unit, getDtBaseModelNumber(unit));
}

// PC/PF/PH evaporators (product cooler, down blast, penthouse): ratings, prices and rules come from pcd-logic.js and the
// pcd-pricing-*.js files, which are loaded on demand for the arrangements on the quote (see loadPcdPricingForQuote).
function isPcdUnit(unit) {
    return unit?.productLine === "PCD";
}

// Code of the drain pan chosen on the quote (the first option line), e.g. "FCPan_SS_IA_IHGC_IED"; options depend on it.
function getPcdPanCode(unit) {
    const optionId = unit.options?.[0]?.optionId;
    return optionId && window.selectSgsPcd?.isPanOptionId(optionId) ? String(optionId).split(":")[1] : undefined;
}

function getPcdBaseModelNumber(unit) {
    return window.selectSgsPcd?.getModelNumber(unit, getPcdPanCode(unit)) ?? "Unavailable";
}

function getEvaporatorModelNumber(unit) {
    return isPcdUnit(unit)
        ? getHandModelNumberText(unit, getPcdBaseModelNumber(unit))
        : isDtUnit(unit)
        ? getDtModelNumber(unit)
        : isCfFamily(unit)
        ? getCfModelNumber(unit)
        : unit.productLine === "STC"
            ? getStcModelNumber(unit)
            : getBtrAirUnitModelNumber(unit);
}

function getBtrFanMotorHpValue(value) {
    if (Number.isFinite(value)) return value;
    if (typeof value !== "string") return null;
    // Accepts "5", "1/3", and mixed numbers such as "1 1/2".
    const parts = value.trim().split(/\s+/);
    let total = 0;
    for (const part of parts) {
        const fraction = part.split("/").map(Number);
        if (fraction.length === 1 && Number.isFinite(fraction[0])) total += fraction[0];
        else if (fraction.length === 2 && fraction.every(Number.isFinite) && fraction[1] !== 0) {
            total += fraction[0] / fraction[1];
        } else return null;
    }
    return parts[0] === "" ? null : total;
}

function renderUnitDetails(unitNumber) {
    activeUnitNumber = Number(unitNumber);
    const unit = quotedUnits[unitNumber];
    const unitRow = unitRows[unitNumber - 1];
    const details = document.getElementById("unit-details-list");
    const emptyMessage = document.getElementById("unit-details-empty");
    details.replaceChildren();

    if (!unit) {
        details.hidden = true;
        emptyMessage.hidden = false;
        optionsPanel.hidden = true;
        updateLineItemActions();
        return;
    }

    const isBtr = unit.productLine === "BTR";
    const isStc = unit.productLine === "STC";
    const isCf = isCfFamily(unit);
    const isDt = isDtUnit(unit);
    const isPcd = isPcdUnit(unit);
    details.classList.toggle("unit-specifications--btr", isBtr || isStc || isCf || isDt || isPcd);
    const options = getUnitOptions(unit);
    renderOptionRows(options, unit);
    optionsPanel.hidden = false;

    const physicalSpecs = isBtr
        ? window.selectSgsBtrPhysicalSpecs?.[getBtrPhysicalModel(unit)]
        : null;
    const shippingWeight = physicalSpecs?.shippingWeightsLb?.[unit.coilMaterial];
    const dimensions = physicalSpecs?.dimensionsIn;
    const fanSpecifications = isBtr ? getBtrFanSpecifications(unit) : null;
    const evaporatorCount = Number(unit.numberOfEvaporators);
    const coolingRows = Number(unit.model?.slice(-1));
    const formatDimension = value => `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} in`;
    const fanMotorHpValue = getBtrFanMotorHpValue(unit.fanHp);
    const fanMotorHp = fanMotorHpValue !== null
        ? `${fanMotorHpValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} HP`
        : undefined;
    // STC fan motors are listed as "<fans> x <HP>"; show the per-fan rating like BTR.
    const stcFanHpValue = isStc ? getBtrFanMotorHpValue(String(unit.fanHp ?? "").split("x").pop()) : null;
    const stcFanMotorHp = stcFanHpValue !== null
        ? `${stcFanHpValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} HP`
        : undefined;
    const stcDimensions = isStc
        ? window.selectSgsStcDimensions?.[unit.model?.match(/^STC(\d)/)?.[1]]?.[unit.fanDiameterIn]?.[unit.rowsDeep]
        : undefined;
    const cfDimensions = isCf ? unit.dimensionsIn : undefined;
    const cfCoilWeight = isCf
        ? unit.coilMaterial === "HDG" ? unit.steelWeightLb : unit.aluminumWeightLb
        : undefined;
    // Actual capacity shown as the unit's real tons of refrigeration (rated BTUH/TD x target TD / 12,000).
    const actualTrValue = Number(unit.coilCapacity) * Number(unit.targetTd) / 12000;
    const actualTr = Number.isFinite(actualTrValue) && unit.coilCapacity != null
        ? `${actualTrValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TR`
        : undefined;
    const primaryFields = isBtr ? [
        ["Number of AHU", unit.numberOfEvaporators],
        ["Actual capacity", actualTr],
        ["Moisture removal", createMoistureRemovalValue(unit)],
        ["Room temp", unit.roomTemperature == null ? undefined : `${unit.roomTemperature} °F`],
        ["Delta T", unit.targetTd == null ? undefined : `${unit.targetTd} °F`],
        ["ESP", `0"`],
        ["Fan diameter", fanSpecifications ? `${fanSpecifications.diameterIn}"` : undefined],
        ["Fan motor(s)", fanMotorHp],
        ["Coil tube diameter", `3/4"`]
    ] : isDt ? [
        ["Number of AHU", unit.numberOfEvaporators],
        ["Actual capacity", actualTr],
        ["Moisture removal", createMoistureRemovalValue(unit)],
        ["Room temp", unit.roomTemperature == null ? undefined : `${unit.roomTemperature} °F`],
        ["Delta T", unit.targetTd == null ? undefined : `${unit.targetTd} °F`],
        ["ESP", `0"`],
        ["Fan quantity", unit.fans],
        ["Fan motor(s)", unit.fanHpText == null ? undefined : `${unit.fanHpText} HP`],
        ["Coil tube diameter", unit.tube === "C" ? `5/8"` : `3/4"`]
    ] : isCf ? [
        ["Number of AHU", unit.numberOfEvaporators],
        ["Actual capacity", actualTr],
        ["Moisture removal", createMoistureRemovalValue(unit)],
        ["Room temp", unit.roomTemperature == null ? undefined : `${unit.roomTemperature} °F`],
        ["Delta T", unit.targetTd == null ? undefined : `${unit.targetTd} °F`],
        ["Rated ESP", unit.esp == null ? undefined : `${unit.esp}"`],
        ["Fan quantity", unit.fans],
        ["Fan motor(s)", unit.fanHp == null ? undefined : `${getEffectiveFanHp(unit).toLocaleString(undefined, { maximumFractionDigits: 2 })} HP`],
        ["Coil tube diameter", unit.tube === "E" ? `1"` : `3/4"`]
    ] : isPcd ? [
        ["Number of AHU", unit.numberOfEvaporators],
        ["Actual capacity", actualTr],
        ["Moisture removal", createMoistureRemovalValue(unit)],
        ["Room temp", unit.roomTemperature == null ? undefined : `${unit.roomTemperature} °F`],
        ["Delta T", unit.targetTd == null ? undefined : `${unit.targetTd} °F`],
        ["Rated ESP", unit.esp == null ? undefined : `${unit.esp}"`],
        ["Fan quantity", unit.fans],
        ["Fan motor(s)", unit.fanHp == null ? undefined : `${unit.fanHp.toLocaleString(undefined, { maximumFractionDigits: 2 })} HP`],
        ["Coil tube diameter", window.selectSgsPcd?.tubeLabels[unit.tube]]
    ] : isStc ? [
        ["Number of AHU", unit.numberOfEvaporators],
        ["Actual capacity", actualTr],
        ["Moisture removal", createMoistureRemovalValue(unit)],
        ["Room temp", unit.roomTemperature == null ? undefined : `${unit.roomTemperature} °F`],
        ["Delta T", unit.targetTd == null ? undefined : `${unit.targetTd} °F`],
        ["ESP", `0"`],
        ["Fan diameter", unit.fanDiameterIn == null ? undefined : `${unit.fanDiameterIn}"`],
        ["Fan motor(s)", stcFanMotorHp],
        ["Coil tube diameter", `3/4"`]
    ] : [
        ["Product line", unit.productLine ?? "IEC"],
        ["# of cells", getUnitCellCount(unit)],
        ["Base HOR", `${unit.baseHor.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MBH`],
        ["Corrected HOR", `${unit.correctedHor.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MBH`],
        ["Required capacity", `${unit.requiredCapacity.toLocaleString()} MBH`],
        ["Capacity match", `${unit.capacityPercent.toFixed(1)}%`],
        ["Refrigerant", unit.refrigerant],
        ["Condensing temperature", `${unit.condensingTemperature} °F`],
        ["Wet bulb temperature", `${unit.wetBulbTemperature} °F`],
        ["Evaporation rate", (result => result ? formatEvaporationRate(result) : undefined)(getEvaporationRate(unit))]
    ];
    const secondaryFields = isBtr ? [
        ["Motor speed", fanSpecifications ? `${fanSpecifications.speedRpm} RPM` : undefined],
        ["Face velocity", unit.faceVelocity == null ? undefined : `${unit.faceVelocity.toLocaleString(undefined, { maximumFractionDigits: 0 })} FPM`],
        ["Cooling rows deep", Number.isInteger(coolingRows) ? `${coolingRows} RD` : undefined],
        ["Fins per inch", "4 FPI"],
        ["Total surface", Number.isFinite(physicalSpecs?.totalSurfaceAreaSqFt)
            ? `${physicalSpecs.totalSurfaceAreaSqFt.toLocaleString()} sq. ft.`
            : undefined],
        ["Coil weight", Number.isFinite(shippingWeight) ? `${shippingWeight.toLocaleString()} lb` : undefined],
        ["Air flow rate", Number.isFinite(unit.airFlowCfm ?? physicalSpecs?.airFlowCfm)
            ? `${(unit.airFlowCfm ?? physicalSpecs.airFlowCfm).toLocaleString()} CFM`
            : undefined],
        ["Length", dimensions ? formatDimension(dimensions.length) : undefined],
        ["Width", dimensions ? formatDimension(dimensions.width) : undefined],
        ["Height", dimensions ? formatDimension(dimensions.height) : undefined]
    ] : isDt ? [
        ["Fan size", `22"`],
        ["Face velocity", unit.faceVelocityFpm == null ? undefined : `${unit.faceVelocityFpm.toLocaleString(undefined, { maximumFractionDigits: 0 })} FPM`],
        ["Cooling rows deep", unit.rowsDeep == null ? undefined : `${unit.rowsDeep} RD`],
        ["Fins per inch", unit.finsPerInch == null ? undefined : `${unit.finsPerInch} FPI`],
        ["Total surface", unit.surfaceAreaSqFt == null ? undefined : `${unit.surfaceAreaSqFt.toLocaleString()} sq. ft.`],
        ["Coil weight", Number.isFinite(unit.coilWeightLb) ? `${unit.coilWeightLb.toLocaleString()} lb` : undefined],
        ["Air flow rate", unit.airFlowCfm == null ? undefined : `${unit.airFlowCfm.toLocaleString()} CFM`],
        ["Length", unit.dimensionsIn ? formatDimension(unit.dimensionsIn[0]) : undefined],
        ["Width", unit.dimensionsIn ? formatDimension(unit.dimensionsIn[1]) : undefined],
        ["Height", unit.dimensionsIn ? formatDimension(unit.dimensionsIn[2]) : undefined]
    ] : isCf ? [
        ["Fan size", unit.fanSize],
        ["Face velocity", unit.faceVelocityFpm == null ? undefined : `${unit.faceVelocityFpm.toLocaleString(undefined, { maximumFractionDigits: 0 })} FPM`],
        ["Cooling rows deep", unit.rowsDeep == null ? undefined : `${unit.rowsDeep} RD`],
        ["Fins per inch", unit.finsPerInch == null ? undefined : `${unit.finsPerInch} FPI`],
        ["Total surface", unit.surfaceAreaSqFt == null ? undefined : `${unit.surfaceAreaSqFt.toLocaleString()} sq. ft.`],
        ["Coil weight", Number.isFinite(cfCoilWeight) ? `${cfCoilWeight.toLocaleString()} lb` : undefined],
        ["Air flow rate", unit.airFlowCfm == null ? undefined : `${unit.airFlowCfm.toLocaleString()} CFM`],
        ["Length", cfDimensions ? formatDimension(cfDimensions[0]) : undefined],
        ["Width", cfDimensions ? formatDimension(cfDimensions[1]) : undefined],
        ["Height", cfDimensions ? formatDimension(cfDimensions[2]) : undefined]
    ] : isPcd ? [
        ["Fan size", unit.fanDiameterIn == null ? undefined : `${unit.fanDiameterIn}"`],
        ["Motor speed", unit.fanRpm == null ? undefined : `${unit.fanRpm} RPM`],
        ["Face velocity", unit.faceVelocityFpm == null ? undefined : `${unit.faceVelocityFpm.toLocaleString(undefined, { maximumFractionDigits: 0 })} FPM`],
        ["Cooling rows deep", unit.rowsDeep == null ? undefined : `${unit.rowsDeep} RD${unit.reheatCoil === "HGR" || unit.reheatCoil === "HBR" ? " + 2 reheat" : ""}`],
        ["Fins per inch", unit.finsPerInch == null ? undefined : `${unit.finsPerInch} FPI`],
        ["Total surface", unit.surfaceAreaSqFt == null ? undefined : `${unit.surfaceAreaSqFt.toLocaleString()} sq. ft.`],
        ["Coil weight", Number.isFinite(unit.coilWeightLb) ? `${unit.coilWeightLb.toLocaleString()} lb` : undefined],
        ["Air flow rate", unit.airFlowCfm == null ? undefined : `${unit.airFlowCfm.toLocaleString()} CFM`],
        ["Length", unit.dimensionsIn ? formatDimension(unit.dimensionsIn[0]) : undefined],
        ["Width", unit.dimensionsIn ? formatDimension(unit.dimensionsIn[1]) : undefined],
        ["Height", unit.dimensionsIn ? formatDimension(unit.dimensionsIn[2]) : undefined]
    ] : isStc ? [
        ["Motor speed", unit.motorRpm == null ? undefined : `${unit.motorRpm} RPM`],
        ["Face velocity", unit.faceVelocityFpm == null ? undefined : `${unit.faceVelocityFpm.toLocaleString(undefined, { maximumFractionDigits: 0 })} FPM`],
        ["Cooling rows deep", unit.rowsDeep == null ? undefined : `${unit.rowsDeep} RD`],
        ["Fins per inch", unit.finsPerInch == null ? undefined : `${unit.finsPerInch} FPI`],
        ["Total surface", unit.surfaceAreaSqFt == null ? undefined : `${unit.surfaceAreaSqFt.toLocaleString()} sq. ft.`],
        ["Coil weight", unit.shippingWeightLb == null ? undefined : `${unit.shippingWeightLb.toLocaleString()} lb`],
        ["Air flow rate", unit.airFlowCfm == null ? undefined : `${unit.airFlowCfm.toLocaleString()} CFM`],
        ["Length", stcDimensions ? formatDimension(stcDimensions[0]) : undefined],
        ["Width", stcDimensions ? formatDimension(stcDimensions[1]) : undefined],
        ["Height", stcDimensions ? formatDimension(stcDimensions[2]) : undefined]
    ] : [
        ["Nominal box size", unit.nominalSize],
        ["Rated R717 capacity", `${unit.r717Tons?.toLocaleString(undefined, { maximumFractionDigits: 1 }) ?? "N/A"} Tons`],
        ["Fan motor", `${unit.fanMotor} HP`],
        ["Air flow", `${unit.airFlowCfm?.toLocaleString() ?? "N/A"} CFM`],
        ["Internal coil volume", `${unit.internalCoilVolume ?? "N/A"} ft³`],
        ["R717 charge", `${unit.r717ChargeLb ?? "N/A"} lb`],
        ["Shipping weight", `${unit.shippingWeightLb?.toLocaleString() ?? "N/A"} lb`],
        ["Heaviest section weight", `${unit.heaviestSectionWeightLb?.toLocaleString() ?? "N/A"} lb`],
        ["Operating weight", `${unit.operatingWeightLb?.toLocaleString() ?? "N/A"} lb`]
    ];

    const model = document.createElement("div");
    model.className = "unit-detail-model";
    const modelLabel = document.createElement("span");
    modelLabel.textContent = "Model";
    const modelValue = document.createElement("strong");
    modelValue.textContent = isBtr ? getBtrAirUnitModelNumber(unit) : getCondenserModelNumber(unit) ?? "—";
    model.append(modelLabel, modelValue);

    const columns = document.createElement("div");
    columns.className = "unit-spec-columns";
    for (const fields of [primaryFields, secondaryFields]) {
        const group = document.createElement("dl");
        for (const [label, value] of fields) {
            const term = document.createElement("dt");
            term.textContent = label;
            const description = document.createElement("dd");
            if (value instanceof Node) description.append(value); else description.textContent = value ?? "—";
            group.append(term, description);
        }
        columns.append(group);
    }
    if (isBtr) {
        model.querySelector("span").textContent = "Model Number";
        modelValue.textContent = getBtrAirUnitModelNumber(unit);
        details.append(columns, model);
    } else if (isPcd) {
        model.querySelector("span").textContent = "Model Number";
        details.append(columns, createHandRows(unit, getHandCounts(unit), getPcdBaseModelNumber(unit)));
    } else if (isStc || isCf || isDt) {
        model.querySelector("span").textContent = "Model Number";
        const handCounts = getHandCounts(unit);
        if (isCf) details.append(columns, createFanPerformanceBlock(unit));
        else details.append(columns);
        if (handCounts) {
            // RH row above LH row, each with its model number and an editable unit count.
            details.append(createHandRows(unit, handCounts, isDt ? getDtBaseModelNumber(unit) : getCfBaseModelNumber(unit)));
        } else {
            modelValue.textContent = getStcModelNumber(unit);
            details.append(model);
        }
    } else {
        details.append(model, columns);
    }

    emptyMessage.hidden = true;
    details.hidden = false;
    updateLineItemActions();
    updateQuotePrices();
}

const cfMotorUpsizeOptionId = "CF_Motor_Upsize";

// When the required bhp per fan is above the rated motor HP, the next standard motor size is required. The price list's
// "CF FL Std Mtr Adds" table gives the adder from the rated motor to the larger one, per motor.
function getMotorUpgrade(unit) {
    if (!isCfFamily(unit)) return null;
    const fan = getFanPerformance(unit);
    if (fan?.status !== "ok" || !fan.overMotor) return null;
    const pricingData = unit.productLine === "FL" ? window.selectSgsFlProductPricing : window.selectSgsCfProductPricing;
    const standardHp = pricingData?.models?.[unit.pricingModel]?.standardHp;
    const adders = pricingData?.motorAdders?.[String(standardHp)];
    if (!adders) return null;
    const sizes = Object.keys(adders).map(Number).sort((a, b) => a - b);
    const hp = sizes.find(size => size >= fan.bhpPerFan - 1e-9);
    const ratedAdder = adders[String(unit.fanHp)];
    if (hp === undefined || hp <= unit.fanHp || !Number.isFinite(ratedAdder) || !Number.isFinite(adders[String(hp)])) return null;
    const perMotor = Math.round((adders[String(hp)] - ratedAdder) * 100) / 100;
    return { hp, ratedHp: unit.fanHp, price: Math.round(perMotor * unit.fans * 100) / 100 };
}

function getEffectiveFanHp(unit) {
    return getMotorUpgrade(unit)?.hp ?? unit.fanHp;
}

// The second option line is locked when it holds a required option: the HGR extra headers on BTR/DT, or the motor adder on CF/FL.
function hasLockedSecondOption(unit) {
    return ((unit.productLine === "BTR" || isDtUnit(unit)) && unit.reheatCoil === "HGR") ||
        (isCfFamily(unit) && Boolean(getMotorUpgrade(unit)));
}

// Moisture removed per air unit, from the Moisture Removal Calculator: room dry bulb at a fixed 75% RH, the unit's airflow and
// its actual capacity (rated BTUH/TD x target TD).
function getMoistureRemoval(unit) {
    const physical = unit.productLine === "BTR" ? window.selectSgsBtrPhysicalSpecs?.[getBtrPhysicalModel(unit)] : undefined;
    const airflowCfm = Number(unit.airFlowCfm ?? physical?.airFlowCfm);
    return window.selectSgsMoistureRemoval?.calculate({
        dryBulbF: unit.roomTemperature == null ? NaN : Number(unit.roomTemperature),
        airflowCfm,
        capacityBtuh: Number(unit.coilCapacity) * Number(unit.targetTd)
    }) ?? null;
}

// Condenser water evaporation from the unit's heat rejection and airflow at the design wet bulb. Airflow is stored per cell for
// IEC models, so quotes saved before the airflow was added still get a value.
function getEvaporationRate(unit) {
    return window.selectSgsEvaporationRate?.calculate({
        wetBulbF: Number(unit.wetBulbTemperature),
        heatRejectionMbh: Number(unit.correctedHor),
        airflowCfm: getCondenserAirflowCfm(unit)
    }) ?? null;
}

function getCondenserAirflowCfm(unit) {
    return Number(unit.airFlowCfm ?? (window.iecEngineeringDetails?.[unit.model]?.airFlowCfm ?? NaN) * getUnitCellCount(unit));
}

function formatEvaporationRate(result) {
    return `${result.gallonsPerMinute.toFixed(1)} GPM (${Math.round(result.gallonsPerHour).toLocaleString()} gal/hr)`;
}

function createMoistureRemovalValue(unit) {
    const result = getMoistureRemoval(unit);
    if (!result) return undefined;
    const value = document.createElement("span");
    value.append(`${result.poundsPerHour.toFixed(1)} lb/hr `);
    const humidity = document.createElement("em");
    humidity.textContent = `(${result.relativeHumidityPercent}% RH)`;
    value.append(humidity);
    return value;
}

// External static pressure is user-definable for CF and FL; it defaults to the rated ESP of the selected rating.
function getUserEsp(unit) {
    return Number.isFinite(unit.customEsp) ? unit.customEsp : Number(unit.esp ?? 0);
}

function getFanPerformance(unit) {
    return isCfFamily(unit) ? window.selectSgsFanPerformance?.calculate(unit, getUserEsp(unit)) ?? null : null;
}

// Total static pressure (internal air pressure drop + ESP) and the fan RPM and bhp it requires at the rated airflow.
function createFanPerformanceBlock(unit) {
    const container = document.createElement("div");
    container.className = "fan-performance";
    const title = document.createElement("h3");
    title.textContent = "Fan Performance";
    const columns = document.createElement("div");
    columns.className = "unit-spec-columns";
    const result = getFanPerformance(unit);
    const inches = value => Number.isFinite(value) ? `${value.toFixed(2)}" W.C.` : undefined;
    const group = () => {
        const list = document.createElement("dl");
        columns.append(list);
        return (label, value) => {
            const term = document.createElement("dt");
            term.textContent = label;
            const description = document.createElement("dd");
            if (value instanceof Node) description.append(value); else description.textContent = value ?? "—";
            list.append(term, description);
        };
    };
    const left = group();
    const right = group();

    const espInput = document.createElement("input");
    espInput.type = "number";
    espInput.min = "0";
    espInput.step = "0.05";
    espInput.value = String(getUserEsp(unit));
    espInput.setAttribute("aria-label", "External static pressure, inches W.C.");
    espInput.className = "fan-esp-input";
    const espUnit = document.createElement("span");
    espUnit.textContent = '"';
    const espBox = document.createElement("span");
    espBox.className = "fan-esp-box";
    espBox.append(espInput, espUnit);
    espInput.addEventListener("change", () => {
        const value = Number(espInput.value);
        unit.customEsp = espInput.value !== "" && Number.isFinite(value) && value >= 0 ? Math.round(value * 1000) / 1000 : undefined;
        if (!saveQuotedUnits()) return;
        renderUnitDetails(activeUnitNumber);
    });

    // Left: the pressure build-up (internal + external = total). Right: what the fan needs to deliver it.
    left("External static pressure", espBox);
    left("Internal pressure drop", inches(result?.internalDrop));
    left("Total static pressure", inches(result?.tsp));
    const ok = result?.status === "ok";
    right("Fan speed", ok ? `${Math.round(result.rpm).toLocaleString()} RPM` : undefined);
    right(unit.fans > 1 ? "Brake hp per fan" : "Brake horsepower", ok ? `${result.bhpPerFan.toFixed(2)} bhp` : undefined);
    if (unit.fans > 1) right("Brake hp total", ok ? `${result.bhpTotal.toFixed(2)} bhp` : undefined);
    container.append(title, columns);
    const notes = {
        "pressure-out-of-range": "Total static pressure is above the fan table at this airflow.",
        "airflow-out-of-range": "This airflow and pressure are outside the fan performance table.",
        "no-internal-data": "No internal air pressure drop is listed for this coil.",
        "no-fan-data": "No fan performance table is listed for this model."
    };
    const note = result?.status === "ok"
        ? (result.overMotor ? (() => {
            const upgrade = getMotorUpgrade(unit);
            return upgrade
                ? `Required bhp exceeds the ${upgrade.ratedHp} HP rated motor; ${upgrade.hp} HP motor adder added to the options.`
                : "Required bhp exceeds the rated motor and no larger motor adder is listed.";
        })()
            : result.belowTableMinimum ? 'Total static pressure is below the lowest table value (0.25"); that column is used.' : "")
        : notes[result?.status];
    if (note) {
        const message = document.createElement("p");
        message.textContent = note;
        message.className = "fan-performance-note";
        container.append(message);
    }
    return container;
}

// RH / LH rows for DT/DTX, CF and FL line items: model number with its editable unit count on the same line.
// The two counts always add up to the number of evaporators.
function createHandRows(unit, counts, baseModel) {
    const container = document.createElement("div");
    container.className = "hand-count-editor";
    container.style.cssText = "display:flex;flex-direction:column;gap:12px;margin-top:14px";
    const inputs = {};
    for (const hand of ["RH", "LH"]) {
        const row = document.createElement("div");
        row.className = "unit-detail-model";
        row.style.cssText = "display:flex;flex-direction:row;align-items:stretch;gap:6px";
        const label = document.createElement("span");
        label.textContent = hand;
        label.style.cssText = "flex:0 0 22px;text-align:right;font-weight:bold;font-size:.78rem;align-self:center";
        const modelBox = document.createElement("strong");
        modelBox.dataset.hand = hand;
        modelBox.style.cssText = "flex:1 1 auto;min-width:0;text-align:center;font-size:.68rem;white-space:nowrap;padding:3px 2px;overflow:hidden;display:flex;align-items:center;justify-content:center";
        modelBox.textContent = baseModel === "Unavailable" ? baseModel : `${baseModel}-${hand}`;
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.max = String(counts.total);
        input.step = "1";
        input.value = String(hand === "RH" ? counts.rh : counts.lh);
        input.setAttribute("aria-label", `# of ${hand} Units`);
        input.title = `# of ${hand} Units (total ${counts.total})`;
        input.style.cssText = "flex:0 0 40px;width:40px;margin:0;padding:0 2px;height:auto;min-height:0;text-align:center;font-size:.75rem;box-sizing:border-box";
        row.append(label, modelBox, input);
        container.append(row);
        inputs[hand] = input;
    }
    // Same "Model Number" caption as the other evaporators, under the model number boxes.
    const caption = document.createElement("span");
    caption.textContent = "Model Number";
    caption.style.cssText = "text-align:center;font-size:.78rem;font-weight:normal;margin-top:-8px";
    container.append(caption);
    const apply = changed => {
        const clamp = value => Math.min(counts.total, Math.max(0, Math.floor(Number(value)) || 0));
        const lh = changed === "RH" ? counts.total - clamp(inputs.RH.value) : clamp(inputs.LH.value);
        unit.lhCount = lh;
        unit.rhCount = counts.total - lh;
        if (!saveQuotedUnits()) return;
        renderUnitDetails(activeUnitNumber);
    };
    inputs.RH.addEventListener("change", () => apply("RH"));
    inputs.LH.addEventListener("change", () => apply("LH"));
    return container;
}

function updateLineItemActions() {
    const unit = Number.isInteger(activeUnitNumber) ? quotedUnits[activeUnitNumber] : null;
    const isSelected = Boolean(unit);
    lineItemActions.hidden = !isSelected;
    if (!isSelected) return;

    copyLineItemButton.textContent = `Copy Line Item #${activeUnitNumber}`;
    editLineItemButton.textContent = `Edit Line Item #${activeUnitNumber}`;
    deleteLineItemButton.textContent = `Delete Line Item #${activeUnitNumber}`;
    copyLineItemButton.disabled = unitRows.every(row => quotedUnits[row.dataset.unitRow]);
}

function selectLineItem(unitNumber) {
    activeUnitNumber = Number(unitNumber);
    for (const row of unitRows) {
        row.setAttribute("aria-selected", String(Number(row.dataset.unitRow) === activeUnitNumber));
    }
    renderUnitDetails(activeUnitNumber);
}

function copySelectedLineItem() {
    const sourceUnit = quotedUnits[activeUnitNumber];
    if (!sourceUnit) return;

    const destinationRow = unitRows.find(row => !quotedUnits[row.dataset.unitRow]);
    if (!destinationRow) return;

    const destinationNumber = Number(destinationRow.dataset.unitRow);
    const sourceRow = unitRows[activeUnitNumber - 1];
    const copy = JSON.parse(JSON.stringify(sourceUnit));
    copy.unitNumber = destinationNumber;
    copy.location = sourceRow.querySelector('[data-unit-field="location"]').value;
    copy.tag = sourceRow.querySelector('[data-unit-field="tag"]').value;
    quotedUnits[destinationNumber] = copy;

    destinationRow.querySelector('[data-unit-field="location"]').value = copy.location;
    destinationRow.querySelector('[data-unit-field="tag"]').value = copy.tag;
    destinationRow.querySelector(".select-unit").textContent = getUnitProductFamily(copy);

    if (!saveQuotedUnits()) return;
    selectLineItem(destinationNumber);
    updateQuotePrices();
}

function editSelectedLineItem() {
    if (!quotedUnits[activeUnitNumber] || !saveProjectData()) return;
    window.location.href = `unit-selection.html?unit=${activeUnitNumber}`;
}

function deleteSelectedLineItem() {
    if (!quotedUnits[activeUnitNumber]) return;

    const remainingUnits = unitRows.flatMap(row => {
        const unit = quotedUnits[row.dataset.unitRow];
        if (!unit || Number(row.dataset.unitRow) === activeUnitNumber) return [];
        return [{
            unit: JSON.parse(JSON.stringify(unit)),
            location: row.querySelector('[data-unit-field="location"]').value,
            tag: row.querySelector('[data-unit-field="tag"]').value
        }];
    });

    quotedUnits = {};
    for (const row of unitRows) {
        row.querySelector('[data-unit-field="location"]').value = "";
        row.querySelector('[data-unit-field="tag"]').value = "";
        row.querySelector(".select-unit").textContent = "Click to Select";
    }

    remainingUnits.forEach((item, index) => {
        const row = unitRows[index];
        const unitNumber = Number(row.dataset.unitRow);
        item.unit.unitNumber = unitNumber;
        item.unit.location = item.location;
        item.unit.tag = item.tag;
        quotedUnits[unitNumber] = item.unit;
        row.querySelector('[data-unit-field="location"]').value = item.location;
        row.querySelector('[data-unit-field="tag"]').value = item.tag;
        row.querySelector(".select-unit").textContent = getUnitProductFamily(item.unit);
    });

    const nextSelection = Math.min(activeUnitNumber, remainingUnits.length);
    if (!saveQuotedUnits()) return;
    if (nextSelection > 0) {
        selectLineItem(nextSelection);
    } else {
        activeUnitNumber = null;
        for (const row of unitRows) row.setAttribute("aria-selected", "false");
        document.getElementById("unit-details-list").replaceChildren();
        document.getElementById("unit-details-list").hidden = true;
        document.getElementById("unit-details-empty").hidden = false;
        optionsPanel.hidden = true;
        updateLineItemActions();
    }
    updateQuotePrices();
}

// Options priced "per Unit" or "per Cell" apply to every unit on the line, so their quantity scales with the unit quantity.
function getOptionQuantityMultiplier(uom, cellCount) {
    return uom === "per Unit" || uom === "per Cell" ? cellCount : 1;
}

function getUnitLinePrice(unit) {
    const productPricing = getProductPricing(unit);
    if (isPricedProductLine(unit) && !productPricing) return null;

    const basePrice = productPricing?.basePrice ?? (Number(unit.price) || 0);
    const cellCount = getUnitCellCount(unit);
    const optionNet = getUnitOptions(unit).reduce((sum, option) => {
        if (!option.optionId) return sum;
        const pricing = getOptionPricing(unit, option.optionId);
        if (!pricing) return sum;
        const optionCount = option.quantity * getOptionQuantityMultiplier(getOptionUom(unit, pricing), cellCount);
        return sum + optionCount * pricing.price * costMultiplier;
    }, 0);
    const writeInOptionNet = usesEvaporatorOptionLayout(unit)
        ? getUnitWriteInOptions(unit).reduce((sum, option) =>
            option.description.trim() && option.quantity > 0
                ? sum + option.quantity * cellCount * option.listPrice * costMultiplier
                : sum, 0)
        : 0;
    return basePrice * cellCount * costMultiplier + optionNet + writeInOptionNet;
}

function getUnitCellCount(unit) {
    const handCounts = getHandCounts(unit);
    if (handCounts) return handCounts.total;
    if (isPcdUnit(unit)) return Math.max(1, Math.floor(Number(unit.numberOfEvaporators)) || 1);
    return Number.isSafeInteger(Number(unit.cellCount)) && Number(unit.cellCount) >= 1
        ? Number(unit.cellCount)
        : 1;
}

function addEngineeringDetails(unit) {
    const details = window.iecEngineeringDetails?.[unit.model];
    if (!details) return unit;

    const cellCount = getUnitCellCount(unit);
    return {
        ...unit,
        nominalSize: unit.nominalSize ?? details.nominalSize,
        r717Tons: unit.r717Tons ?? details.r717Tons * cellCount,
        shippingWeightLb: unit.shippingWeightLb ?? details.shippingWeightLb * cellCount,
        heaviestSectionWeightLb: unit.heaviestSectionWeightLb ?? details.heaviestSectionWeightLb,
        operatingWeightLb: unit.operatingWeightLb ?? details.operatingWeightLb * cellCount
    };
}

// Evaporative condensers (IEC, DTC) end their model number with the number of cells. Catalogue DTC models already end in a
// single-cell "1", which is replaced by the cell count; IEC models get the count appended.
function getCondenserModelNumber(unit) {
    const model = unit.model;
    if (typeof model !== "string") return model;
    const cells = getUnitCellCount(unit);
    if (/^DTC-/.test(model)) return model.replace(/\d+$/, "") + cells;
    if (/^IEC-/.test(model)) return model + cells;
    return model;
}

function getUnitProductFamily(unit) {
    if (isPcdUnit(unit)) return unit.arrangement ?? "PCD";
    return unit.productLine ?? (typeof unit.model === "string" ? unit.model.match(/^(IEC|DTC)-/)?.[1] : null) ?? "IEC";
}

function isPricedProductLine(unit) {
    return unit.productLine === "IEC" || unit.productLine === "DTC" ||
        unit.productLine === "BTR" || unit.productLine === "STC" || isCfFamily(unit) || isDtUnit(unit) || isPcdUnit(unit) ||
        typeof unit.model === "string" && /^(IEC|DTC)-/.test(unit.model);
}

function getProductPricing(unit) {
    if (unit.productLine === "BTR") {
        const pricingModel = getBtrPhysicalModel(unit);
        const materialPricing = window.selectSgsBtrProductPricing?.models?.[pricingModel]?.[unit.coilMaterial];
        const basePrice = materialPricing?.basePrices?.[unit.defrostType];
        if (!materialPricing || !Number.isFinite(basePrice)) return null;
        if (unit.reheatCoil === "HGR" && !materialPricing.options.some(option => option.id === "Add_Head_HGR")) {
            return null;
        }

        const hygienicCoverPricing = materialPricing.options.find(option =>
            option.id === "FCPan_SS_Welded_IA_IHGC_IED"
        );
        if (!hygienicCoverPricing) return null;
        const drainPanOptions = [
            {
                id: btrNoCoverOptionId,
                label: "Full Coverage Drain Pan w/o Cover",
                price: 0,
                uom: "per Unit"
            },
            {
                id: btrInsulatedCoverOptionId,
                label: "Full Coverage Drain Pan w/ SS Insulated Cover",
                price: 0,
                uom: "per Unit"
            },
            {
                id: btrHygienicCoverOptionId,
                label: "Full Coverage Drain Pan w/ Fully Welded SS Insulated Cover (Hygienic)",
                price: hygienicCoverPricing.price,
                uom: "per Unit"
            }
        ];
        return {
            basePrice,
            options: [
                ...drainPanOptions,
                ...materialPricing.options.filter(option =>
                    (!option.id.startsWith("FCPan_") || option.id.includes("HeatTape")) &&
                    (option.id !== "inv_ready_mtr_WD" || unit.defrostType === "WD")
                )
            ]
        };
    }

    if (unit.productLine === "STC") {
        const pricingModel = unit.pricingModel;
        const pricing = window.selectSgsStcProductPricing?.models?.[pricingModel];
        const pricingKey = unit.defrostType === "HTS" ? "HTS" : "A/HGC";
        const basePrice = pricing?.basePrices?.[pricingKey];
        if (!pricing || !Number.isFinite(basePrice)) return null;
        return {
            basePrice,
            options: [
                {
                    id: stcStandardPanOptionId,
                    label: "Standard Drain Pan (no cover)",
                    price: 0,
                    uom: "per Unit"
                },
                // Pan cover wording matches the CF and FL evaporators.
                ...(pricing.options ?? []).map(option => ({
                    ...option,
                    label: option.id === "Insulated_Pan_Cover" ? "Standard Drain Pan w/ Mill Galv. Insulated Cover" : option.label,
                    uom: "per Unit"
                }))
            ]
        };
    }

    if (isDtUnit(unit)) {
        const pricingData = window.selectSgsDtProductPricing;
        const pricing = pricingData?.models?.[unit.pricingModel];
        const defrostKey = { A: "A_HGC", HGC: "A_HGC", HGS: "HGS_HGP", HGP: "HGS_HGP", HTS: "HTS_HTP", HTP: "HTS_HTP", WD: "WD", ED: "ED", EDL: "EDL" }[unit.defrostType];
        const basePrice = pricing?.basePrices?.[defrostKey];
        if (!pricing || !Number.isFinite(basePrice)) return null;
        // Pan options follow the database option codes: A/HGC/ED (IA_IHGC_IED), HGS/HGP/HTS/HTP (HGP_HGS_HTP_HTS) and EDL
        // each have their own full coverage pan prices. DT/DTX units only come with a full coverage pan: the base price
        // includes "w/o Cover" (A, HGC, ED, WD) or the SS insulated cover (HGS, HGP, HTS, HTP, EDL).
        const includedCover = ["HGS", "HGP", "HTS", "HTP", "EDL"].includes(unit.defrostType);
        const panCoverOptions = {
            A: ["DT_Pan_SS_Ins_Cover", "DT_Pan_Hygienic_IA"],
            HGC: ["DT_Pan_SS_Ins_Cover", "DT_Pan_Hygienic_IA"],
            ED: ["DT_Pan_SS_Ins_Cover", "DT_Pan_Hygienic_IA"],
            WD: [],
            HGS: ["DT_Pan_Hygienic_HG"],
            HGP: ["DT_Pan_Hygienic_HG"],
            HTS: ["DT_Pan_Hygienic_HG"],
            HTP: ["DT_Pan_Hygienic_HG"],
            EDL: ["DT_Pan_Hygienic_EDL"]
        }[unit.defrostType] ?? [];
        const electricDefrost = ["ED", "EDL"].includes(unit.defrostType);
        const sixRows = Number(unit.rowsDeep) === 6;
        const isOptionApplicable = id => {
            if (dtPanCoverOptionIds.includes(id)) return panCoverOptions.includes(id);
            // Only gold epoxy fins can be combined with defrost heaters.
            if (electricDefrost && ["DT_Electrofin", "DT_Heresite"].includes(id)) return false;
            // Reheat is for aluminum and copper tube coils; electric reheat is for 6 row units only.
            if (id === "DT_Add_Head_HGR") return unit.reheatCoil === "HGR";
            if (["DT_Electric_Reheat", "DT_Add_Hdrs_HGR"].includes(id) && !["AL", "CU"].includes(unit.coilMaterial)) return false;
            // Electric reheat cannot be combined with the hot gas reheat coil.
            if (id === "DT_Electric_Reheat" && unit.reheatCoil === "HGR") return false;
            if (id === "DT_Electric_Reheat" && !sixRows) return false;
            if (id === "DT_Brass_Distributor") return unit.coilMaterial === "HDG";
            if (id === "DT_TEV_Mount") return unit.coilMaterial === "CU" && unit.refrigerantFeed === "DX";
            if (id === "DT_Coil_End_Covers") return unit.defrostType === "WD";
            if (id === "DT_Coil_End_Covers_ED") return ["ED", "EDL"].includes(unit.defrostType);
            if (id === "DT_Inverter_WD_Motor") return unit.defrostType === "WD";
            return true;
        };
        return {
            basePrice,
            options: [
                {
                    id: dtStandardPanOptionId,
                    label: includedCover
                        ? "Full Coverage Drain Pan w/ SS Insulated Cover"
                        : "Full Coverage Drain Pan w/o Cover",
                    price: 0,
                    uom: "per Unit"
                },
                ...pricingData.optionDefinitions.flatMap((definition, index) => {
                    const price = pricing.options?.[index] ?? 0;
                    // Some full coverage pans are $0 in the database (no cover, or included in the base price).
                    if ((!price && !dtPanCoverOptionIds.includes(definition.id)) || !isOptionApplicable(definition.id)) return [];
                    return [{ ...definition, price, uom: "per Unit" }];
                })
            ]
        };
    }

    if (isCfFamily(unit)) {
        const pricingData = unit.productLine === "FL" ? window.selectSgsFlProductPricing : window.selectSgsCfProductPricing;
        const pricing = pricingData?.models?.[unit.pricingModel];
        const defrostKey = { WD: "WD", A: "A_HGC", HGC: "A_HGC", HGS: "HGS_HGP", HGP: "HGS_HGP", ED: "ED", EDL: "EDL" }[unit.defrostType];
        const basePrice = pricing?.basePrices?.[defrostKey];
        const motorAdder = pricingData?.motorAdders?.[String(pricing?.standardHp)]?.[String(unit.fanHp)];
        if (!pricing || !Number.isFinite(basePrice) || !Number.isFinite(motorAdder)) return null;
        // Insulated covers upgrade A, HGC and ED units; hot gas pan and EDL units already include a mill galvanized cover.
        const insulatedCoverDefrost = ["A", "HGC", "ED"].includes(unit.defrostType);
        const includedCover = ["HGS", "HGP", "EDL"].includes(unit.defrostType);
        // Water defrost has no pan cover prices in the price list.
        const panCoverOptions = unit.defrostType === "WD"
            ? []
            : insulatedCoverDefrost
                ? ["CF_Ins_Pan_Cover_MG", "CF_Ins_Pan_Cover_SS"]
                : ["CF_SS_Pan_Cover"];
        const definitions = pricingData.optionDefinitions;
        return {
            basePrice: basePrice + motorAdder * unit.fans,
            options: [
                {
                    id: cfStandardPanOptionId,
                    label: includedCover
                        ? "Standard Drain Pan w/ Mill Galv. Insulated Cover"
                        : "Standard Drain Pan (no cover)",
                    price: 0,
                    uom: "per Unit"
                },
                ...(() => {
                    const upgrade = getMotorUpgrade(unit);
                    return upgrade ? [{
                        id: cfMotorUpsizeOptionId,
                        label: `Upsize Fan Motor(s) from ${upgrade.ratedHp} HP to ${upgrade.hp} HP`,
                        price: upgrade.price,
                        uom: "per Unit"
                    }] : [];
                })(),
                ...definitions.flatMap((definition, index) => {
                    const price = pricing.options?.[index];
                    if (!price) return [];
                    if (cfPanCoverOptionIds.includes(definition.id) && !panCoverOptions.includes(definition.id)) return [];
                    const panLabels = {
                        CF_Ins_Pan_Cover_MG: "Standard Drain Pan w/ Mill Galv. Insulated Cover",
                        CF_Ins_Pan_Cover_SS: "SS Pan Cover"
                    };
                    return [{ ...definition, label: panLabels[definition.id] ?? definition.label, price, uom: "per Unit" }];
                })
            ]
        };
    }

    if (isPcdUnit(unit)) {
        const pricingData = window.selectSgsPcdPricing?.[unit.arrangement];
        const basePrice = pricingData?.models?.[unit.priceModel]?.base?.[unit.defrostType];
        if (!Number.isFinite(basePrice) || basePrice <= 0) return null;
        return { basePrice, options: window.selectSgsPcd.getOptions(pricingData, unit, getPcdPanCode(unit)) };
    }

    return productPrices[unit.model] ?? null;
}

function getProductOptions(unit) {
    return getProductPricing(unit)?.options ?? [];
}

function getOptionPricing(unit, optionId) {
    return getProductOptions(unit).find(option => option.id === optionId) ?? null;
}

function getOptionUom(unit, pricing) {
    return usesEvaporatorOptionLayout(unit) ? "per Unit" : pricing?.uom ?? "—";
}

// Option rows grow like the line items: the default number of rows is shown, and one more empty row is added
// whenever every row is filled (up to a limit). Empty trailing rows beyond the default are removed again.
const maxOptionLineCount = 60;
const visibleOptionRowCount = 10;

function getDefaultOptionLineCount(unit) {
    if (isDtUnit(unit)) return dtSelectableOptionLineCount + 1;
    if (isCfFamily(unit)) return cfSelectableOptionLineCount + 1;
    if (isPcdUnit(unit)) return pcdSelectableOptionLineCount + 1;
    return usesEvaporatorOptionLayout(unit) ? btrSelectableOptionLineCount + 1 : optionLineCount;
}

function getUnitOptionLineCount(unit) {
    let lastFilled = -1;
    if (Array.isArray(unit.options)) {
        unit.options.forEach((option, index) => {
            if (option?.optionId) lastFilled = index;
        });
    }
    return Math.min(maxOptionLineCount, Math.max(getDefaultOptionLineCount(unit), lastFilled + 2));
}

function getUnitOptions(unit) {
    // The PC/PF/PH prices load on demand; until they arrive, keep the saved options instead of clearing them as unavailable.
    if (isPcdUnit(unit) && !window.selectSgsPcdPricing?.[unit.arrangement]) {
        return Array.isArray(unit.options) && unit.options.length
            ? unit.options
            : Array.from({ length: getUnitOptionLineCount(unit) }, () => ({ optionId: "", quantity: 1 }));
    }
    const availableOptions = getProductOptions(unit);
    const availableOptionIds = new Set(availableOptions.map(option => option.id));
    const lineCount = getUnitOptionLineCount(unit);
    if (!Array.isArray(unit.options)) {
        unit.options = Array.from({ length: lineCount }, (_, index) => ({
            optionId: "",
            quantity: 1
        }));
    }

    unit.options = Array.from({ length: lineCount }, (_, index) => {
        const option = unit.options[index];
        const btrOptionId = unit.productLine === "BTR"
            ? ({
                FCPan_NoCover_WD: btrNoCoverOptionId,
                FCPan_SS_Riveted_HGP_HGS: btrInsulatedCoverOptionId,
                FCPan_SS_Riveted_IA_IHGC_IED: btrInsulatedCoverOptionId,
                FCPan_SS_Welded_HGP_HGS: btrHygienicCoverOptionId,
                FCPan_SS_Welded_IA_IHGC_IED: btrHygienicCoverOptionId,
                FCPan_SS_Welded_HGP_HGS_HTP_HTS: btrHygienicCoverOptionId
            }[option?.optionId] ?? option?.optionId)
            : option?.optionId;
        const optionId = btrOptionId === legacyHdgOptionId ? hdgOptionId : btrOptionId;
        return {
            optionId: availableOptionIds.has(optionId) ? optionId : "",
            quantity: Number.isInteger(Number(option?.quantity)) && Number(option.quantity) >= 1
                ? Number(option.quantity)
                : 1
        };
    });

    if (unit.productLine === "BTR") {
        let hasDrainPanOption = false;
        for (const option of unit.options) {
            if (!isBtrDrainPanOptionId(option.optionId)) continue;
            if (hasDrainPanOption) option.optionId = "";
            else hasDrainPanOption = true;
        }
        const drainPanIndex = unit.options.findIndex(option => isBtrDrainPanOptionId(option.optionId));
        if (drainPanIndex > 0) {
            [unit.options[0], unit.options[drainPanIndex]] = [unit.options[drainPanIndex], unit.options[0]];
        }
        if (drainPanIndex === -1) {
            unit.options[0].optionId = unit.defrostType === "WD"
                ? btrNoCoverOptionId
                : btrInsulatedCoverOptionId;
        }
        if (unit.reheatCoil === "HGR" && availableOptionIds.has("Add_Head_HGR")) {
            const drainPan = unit.options[0];
            const selectedOptions = unit.options.slice(1).filter(option =>
                option.optionId && option.optionId !== "Add_Head_HGR"
            ).slice(0, lineCount - 2);
            unit.options.splice(
                0,
                unit.options.length,
                drainPan,
                { optionId: "Add_Head_HGR", quantity: 1 },
                ...selectedOptions,
                ...Array.from({ length: lineCount - selectedOptions.length - 2 }, () => ({
                    optionId: "",
                    quantity: 1
                }))
            );
        }
    }

    if (unit.productLine === "STC") {
        let hasDrainPanOption = false;
        for (const option of unit.options) {
            if (!isStcDrainPanOptionId(option.optionId)) continue;
            if (hasDrainPanOption) option.optionId = "";
            else hasDrainPanOption = true;
        }
        const drainPanIndex = unit.options.findIndex(option => isStcDrainPanOptionId(option.optionId));
        if (drainPanIndex > 0) {
            [unit.options[0], unit.options[drainPanIndex]] = [unit.options[drainPanIndex], unit.options[0]];
        }
        if (drainPanIndex === -1) unit.options[0].optionId = stcStandardPanOptionId;
    }

    if (isCfFamily(unit) || isDtUnit(unit)) {
        let hasDrainPanOption = false;
        for (const option of unit.options) {
            if (!isCfDrainPanOptionId(option.optionId)) continue;
            if (hasDrainPanOption) option.optionId = "";
            else hasDrainPanOption = true;
        }
        const drainPanIndex = unit.options.findIndex(option => isCfDrainPanOptionId(option.optionId));
        if (drainPanIndex > 0) {
            [unit.options[0], unit.options[drainPanIndex]] = [unit.options[drainPanIndex], unit.options[0]];
        }
        if (drainPanIndex === -1) unit.options[0].optionId = isDtUnit(unit) ? dtStandardPanOptionId : cfStandardPanOptionId;
    }

    // PC/PF/PH: one required drain pan line first (the first pan offered for the unit's defrost type by default).
    if (isPcdUnit(unit)) {
        let hasDrainPanOption = false;
        for (const option of unit.options) {
            if (!window.selectSgsPcd.isPanOptionId(option.optionId)) continue;
            if (hasDrainPanOption) option.optionId = "";
            else hasDrainPanOption = true;
        }
        const drainPanIndex = unit.options.findIndex(option => window.selectSgsPcd.isPanOptionId(option.optionId));
        if (drainPanIndex > 0) {
            [unit.options[0], unit.options[drainPanIndex]] = [unit.options[drainPanIndex], unit.options[0]];
        }
        if (drainPanIndex === -1) {
            unit.options[0].optionId = availableOptions.find(option => option.pan)?.id ?? "";
        }
    }

    // HGR reheat coil (as on the BTR): the additional set of headers is a required, locked second line.
    if (isDtUnit(unit) && unit.reheatCoil === "HGR" && availableOptionIds.has("DT_Add_Head_HGR")) {
        const drainPan = unit.options[0];
        const selectedOptions = unit.options.slice(1).filter(option =>
            option.optionId && option.optionId !== "DT_Add_Head_HGR"
        ).slice(0, lineCount - 2);
        unit.options.splice(
            0,
            unit.options.length,
            drainPan,
            { optionId: "DT_Add_Head_HGR", quantity: 1 },
            ...selectedOptions,
            ...Array.from({ length: lineCount - selectedOptions.length - 2 }, () => ({ optionId: "", quantity: 1 }))
        );
    }

    // CF and FL: the motor adder is a required, locked second line whenever the required bhp exceeds the rated motor.
    if (isCfFamily(unit)) {
        const upgrade = getMotorUpgrade(unit);
        const hasAdder = unit.options.some(option => option.optionId === cfMotorUpsizeOptionId);
        if (upgrade || hasAdder) {
            const drainPan = unit.options[0];
            const selectedOptions = unit.options.slice(1).filter(option => option.optionId && option.optionId !== cfMotorUpsizeOptionId);
            const length = Math.min(maxOptionLineCount, Math.max(lineCount, selectedOptions.length + (upgrade ? 3 : 2)));
            const head = upgrade ? [drainPan, { optionId: cfMotorUpsizeOptionId, quantity: 1 }] : [drainPan];
            unit.options.splice(
                0,
                unit.options.length,
                ...head,
                ...selectedOptions.slice(0, length - head.length),
                ...Array.from({ length: Math.max(0, length - head.length - selectedOptions.length) }, () => ({ optionId: "", quantity: 1 }))
            );
        }
    }

    return unit.options;
}

// BTR and STC evaporators share one option layout: a single drain pan selector,
// six selectable option rows, and three write-in rows.
function usesEvaporatorOptionLayout(unit) {
    return unit.productLine === "BTR" || unit.productLine === "STC" || isCfFamily(unit) || isDtUnit(unit) || isPcdUnit(unit);
}

function isCfDrainPanOptionId(optionId) {
    return optionId === cfStandardPanOptionId || cfPanCoverOptionIds.includes(optionId) ||
        optionId === dtStandardPanOptionId || dtPanCoverOptionIds.includes(optionId);
}

function isStcDrainPanOptionId(optionId) {
    return optionId === stcStandardPanOptionId || stcPanCoverOptionIds.includes(optionId);
}

function isDrainPanOptionId(unit, optionId) {
    if (isPcdUnit(unit)) return window.selectSgsPcd.isPanOptionId(optionId);
    return isCfFamily(unit) || isDtUnit(unit)
        ? isCfDrainPanOptionId(optionId)
        : unit.productLine === "STC"
            ? isStcDrainPanOptionId(optionId)
            : isBtrDrainPanOptionId(optionId);
}

function isBtrDrainPanOptionId(optionId) {
    return [
        btrNoCoverOptionId,
        btrInsulatedCoverOptionId,
        btrHygienicCoverOptionId
    ].includes(optionId);
}

function getUnitWriteInOptions(unit) {
    if (!Array.isArray(unit.writeInOptions)) {
        unit.writeInOptions = Array.from({ length: writeInOptionCount }, () => ({
            description: "",
            quantity: 0,
            listPrice: 0
        }));
    }

    unit.writeInOptions = Array.from({ length: writeInOptionCount }, (_, index) => {
        const option = unit.writeInOptions[index];
        const quantity = Number(option?.quantity);
        const listPrice = Number(option?.listPrice);
        return {
            description: typeof option?.description === "string" ? option.description : "",
            quantity: Number.isInteger(quantity) && quantity >= 0 ? quantity : 0,
            listPrice: Number.isFinite(listPrice) && listPrice >= 0 ? listPrice : 0
        };
    });
    return unit.writeInOptions;
}

function renderOptionRows(options, unit) {
    optionRows.replaceChildren();
    drainPanRows.replaceChildren();
    const isBtr = usesEvaporatorOptionLayout(unit);
    drainPanOptionPanel.hidden = !isBtr;
    writeInOptionPanel.hidden = !isBtr;
    document.getElementById("options-heading").textContent = isBtr
        ? "Options (per Evaporator)"
        : "Options (per UOM)";

    const productOptions = getProductOptions(unit);
    if (isBtr) {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td><select data-option-select="0" aria-label="Drain pan option">
                <option value="">Select a drain pan option</option>
            </select></td>
            <td aria-hidden="true"></td>
            <td data-option-uom="0">per Unit</td>
            <td data-option-list-price="0" class="option-price"></td>
            <td data-option-net-price="0" class="option-price">${formatCurrency(0)}</td>
        `;
        const select = row.querySelector('[data-option-select="0"]');
        for (const productOption of productOptions.filter(option => isDrainPanOptionId(unit, option.id))) {
            const optionElement = document.createElement("option");
            optionElement.value = productOption.id;
            optionElement.textContent = productOption.label;
            select.append(optionElement);
        }
        select.value = options[0].optionId;
        drainPanRows.append(row);
    }

    const selectableOptions = isBtr ? options.slice(1) : options;
    const optionChoices = isBtr
        ? productOptions.filter(option => !isDrainPanOptionId(unit, option.id))
        : productOptions;
    selectableOptions.forEach((option, rowIndex) => {
        const index = isBtr ? rowIndex + 1 : rowIndex;
        const row = document.createElement("tr");
        const isRequiredReheatOption = hasLockedSecondOption(unit) && index === 1;
        row.innerHTML = `
            <td><div class="drag-cell"><span class="drag-grip"></span><select data-option-select="${index}" aria-label="Selectable option ${rowIndex + 1}" ${isRequiredReheatOption ? "disabled" : ""}>
                <option value="">Select an option</option>
                <option value="${deselectOptionValue}">Deselect option</option>
            </select></div></td>
            <td><input data-option-quantity="${index}" type="number" min="1" step="1" value="${option.quantity}" aria-label="Option ${rowIndex + 1} quantity" ${isRequiredReheatOption ? "disabled" : ""}></td>
            <td data-option-uom="${index}">${isBtr ? "per Unit" : "—"}</td>
            <td data-option-list-price="${index}" class="option-price"></td>
            <td data-option-net-price="${index}" class="option-price">${formatCurrency(0)}</td>
        `;
        const select = row.querySelector(`[data-option-select="${index}"]`);
        for (const productOption of optionChoices) {
            const optionElement = document.createElement("option");
            optionElement.value = productOption.id;
            optionElement.textContent = productOption.label;
            select.append(optionElement);
        }
        select.value = option.optionId;
        wireOptionDrag(row, "option", index);
        optionRows.append(row);
    });

    if (isBtr) renderWriteInOptions(unit);
    refreshOptionGrips();
    sizeOptionScroll();
}

const selectableOptionsWrapper = document.getElementById("selectable-options-wrapper");

// Ten option rows show at once; more rows scroll inside the table.
function sizeOptionScroll() {
    const rows = [...optionRows.children];
    if (rows.length <= visibleOptionRowCount) {
        selectableOptionsWrapper.style.maxHeight = "";
        return;
    }
    const headerHeight = selectableOptionsWrapper.querySelector("thead").offsetHeight;
    const rowsHeight = rows.slice(0, visibleOptionRowCount).reduce((sum, row) => sum + row.offsetHeight, 0);
    selectableOptionsWrapper.style.maxHeight = `${headerHeight + rowsHeight + 2}px`;
}

// Adds (or removes) trailing empty rows after an edit so there is always exactly one empty row after the last
// filled one, beyond the default number of rows.
function syncOptionRows(unit) {
    const isBtr = usesEvaporatorOptionLayout(unit);
    const expectedRows = getUnitOptionLineCount(unit) - (isBtr ? 1 : 0);
    if (optionRows.children.length === expectedRows) return false;
    const options = getUnitOptions(unit);
    const scrollTop = selectableOptionsWrapper.scrollTop;
    renderOptionRows(options, unit);
    selectableOptionsWrapper.scrollTop = scrollTop;
    optionRows.lastElementChild?.scrollIntoView({ block: "nearest" });
    return true;
}

function renderWriteInOptions(unit) {
    writeInOptionRows.replaceChildren();
    for (const [index, option] of getUnitWriteInOptions(unit).entries()) {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td><div class="drag-cell"><span class="drag-grip"></span><input data-write-in-field="description" data-write-in-index="${index}" type="text" aria-label="Write-in option ${index + 1} description"></div></td>
            <td><input data-write-in-field="quantity" data-write-in-index="${index}" type="number" min="0" step="1" aria-label="Write-in option ${index + 1} quantity"></td>
            <td data-write-in-uom="${index}">per Unit</td>
            <td><input data-write-in-field="listPrice" data-write-in-list-price="${index}" data-write-in-index="${index}" type="number" min="0" step="any" aria-label="Write-in option ${index + 1} list price"></td>
            <td data-write-in-net-price="${index}" class="option-price">${formatCurrency(0)}</td>
        `;
        row.querySelector('[data-write-in-field="description"]').value = option.description;
        row.querySelector('[data-write-in-field="quantity"]').value = String(option.quantity);
        row.querySelector('[data-write-in-field="listPrice"]').value = String(option.listPrice);
        wireOptionDrag(row, "writeIn", index);
        writeInOptionRows.append(row);
    }
    refreshOptionGrips();
}

function writeInOptionIsFilled(option) {
    return option.description.trim() !== "" || option.quantity > 0 || option.listPrice > 0;
}

// Drag and drop reordering of options: drag the grip and drop on another row of the same table. Only filled rows
// move, the list stays packed, and the required hot gas reheat option stays where it is. Drain pan options are
// not draggable, and write-in options only move within the write-in table.
let draggedOption = null;

function optionRowIsFilled(row, kind) {
    if (kind === "option") {
        const select = row.querySelector("[data-option-select]");
        return Boolean(select?.value) && select.value !== deselectOptionValue && !select.disabled;
    }
    return writeInOptionIsFilled({
        description: row.querySelector('[data-write-in-field="description"]').value,
        quantity: Number(row.querySelector('[data-write-in-field="quantity"]').value) || 0,
        listPrice: Number(row.querySelector('[data-write-in-field="listPrice"]').value) || 0
    });
}

// Shows the grip, and allows dragging, only on rows that are filled.
function refreshOptionGrips() {
    for (const [tbody, kind] of [[optionRows, "option"], [writeInOptionRows, "writeIn"]]) {
        for (const row of tbody.children) {
            const grip = row.querySelector(".drag-grip");
            const active = optionRowIsFilled(row, kind);
            grip.draggable = active;
            grip.classList.toggle("active", active);
            grip.title = active ? "Drag to reorder" : "";
        }
    }
}

function wireOptionDrag(row, kind, index) {
    const grip = row.querySelector(".drag-grip");
    grip.addEventListener("dragstart", event => {
        if (!optionRowIsFilled(row, kind)) {
            event.preventDefault();
            return;
        }
        draggedOption = { kind, index };
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", `${kind}:${index}`);
        row.style.opacity = "0.5";
    });
    grip.addEventListener("dragend", () => {
        draggedOption = null;
        row.style.opacity = "";
        for (const item of row.parentElement?.children ?? []) item.style.outline = "";
    });
    row.addEventListener("dragover", event => {
        if (draggedOption?.kind !== kind) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        row.style.outline = "2px solid #00529b";
    });
    row.addEventListener("dragleave", () => {
        row.style.outline = "";
    });
    row.addEventListener("drop", event => {
        if (draggedOption?.kind !== kind) return;
        event.preventDefault();
        row.style.outline = "";
        const from = draggedOption.index;
        draggedOption = null;
        if (kind === "option") moveOption(from, index);
        else moveWriteInOption(from, index);
    });
}

function reorderPacked(items, isMovable, isFilled, fromIndex, toIndex, emptyItem) {
    // Movable items are the filled, unlocked ones. They are reassigned, in the new order, to the unlocked slots;
    // locked items keep their slot and empties fill the rest.
    const movableIndexes = items.map((item, i) => i).filter(i => isFilled(items[i]) && isMovable(i));
    const fromPos = movableIndexes.indexOf(fromIndex);
    if (fromPos === -1) return null;
    let toPos = movableIndexes.indexOf(toIndex);
    if (toPos === -1) {
        if (!isMovable(toIndex)) return null;
        toPos = movableIndexes.length - 1;
    }
    if (fromPos === toPos) return null;
    const moving = movableIndexes.map(i => items[i]);
    const [moved] = moving.splice(fromPos, 1);
    moving.splice(toPos, 0, moved);
    const empties = items.filter((item, i) => isMovable(i) && !isFilled(item));
    const result = items.slice();
    const queue = [...moving, ...empties];
    items.forEach((item, i) => {
        if (isMovable(i)) result[i] = queue.shift() ?? emptyItem();
    });
    return result;
}

function moveOption(fromIndex, toIndex) {
    const unit = quotedUnits[activeUnitNumber];
    if (!unit) return;
    const options = getUnitOptions(unit);
    const start = usesEvaporatorOptionLayout(unit) ? 1 : 0;
    const lockedIndex = usesEvaporatorOptionLayout(unit) && hasLockedSecondOption(unit) ? 1 : -1;
    const slice = options.slice(start);
    const result = reorderPacked(
        slice,
        i => i + start !== lockedIndex,
        option => Boolean(option.optionId),
        fromIndex - start,
        toIndex - start,
        () => ({ optionId: "", quantity: 1 })
    );
    if (!result) return;
    options.splice(start, options.length - start, ...result);
    renderOptionRows(options, unit);
    saveQuotedUnits();
    updateQuotePrices();
}

function moveWriteInOption(fromIndex, toIndex) {
    const unit = quotedUnits[activeUnitNumber];
    if (!unit) return;
    const options = getUnitWriteInOptions(unit);
    const result = reorderPacked(
        options,
        () => true,
        writeInOptionIsFilled,
        fromIndex,
        toIndex,
        () => ({ description: "", quantity: 0, listPrice: 0 })
    );
    if (!result) return;
    unit.writeInOptions = result;
    renderWriteInOptions(unit);
    saveQuotedUnits();
    updateQuotePrices();
}

function saveQuotedUnits() {
    try {
        sessionStorage.setItem("selectsgs-quoted-units", JSON.stringify(quotedUnits));
        sessionStorage.setItem("selectsgs-unit-rows", JSON.stringify(getUnitData()));
    } catch (error) {
        formError.textContent = "Quote line items could not be saved in this browser. Check your browser storage settings and try again.";
        formError.hidden = false;
        console.error("Could not save quoted units.", error);
        return false;
    }

    if (!activeProjectId && projectForm.checkValidity()) return createProjectInTree();
    return saveActiveProjectToTree();
}

// The PC/PF/PH price files are large, so only the arrangements that are on the quote are loaded, after the page is shown.
function loadPcdPricingForQuote() {
    const sources = document.getElementById("pcd-data-sources")?.dataset ?? {};
    const needed = [...new Set(Object.values(quotedUnits).filter(isPcdUnit).map(unit => unit.arrangement))]
        .filter(arrangement => sources[`${String(arrangement).toLowerCase()}Pricing`] && !window.selectSgsPcdPricing?.[arrangement]);
    if (!needed.length) return;
    Promise.all(needed.map(arrangement => new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = sources[`${arrangement.toLowerCase()}Pricing`];
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Could not load ${arrangement} pricing`));
        document.head.append(script);
    }))).then(() => {
        updateQuotePrices();
        if (activeUnitNumber && quotedUnits[activeUnitNumber]) renderUnitDetails(activeUnitNumber);
    }).catch(error => {
        formError.textContent = "PC/PF/PH pricing could not be loaded. Refresh the page and try again.";
        formError.hidden = false;
        console.error("Could not load PC/PF/PH pricing.", error);
    });
}

function updateQuotePrices() {
    syncUnitRows();
    let total = 0;
    const unavailableModels = [];
    for (const row of unitRows) {
        const unitNumber = row.dataset.unitRow;
        const unit = quotedUnits[unitNumber];
        if (!unit) {
            row.querySelector("[data-unit-price]").textContent = "—";
            continue;
        }

        const linePrice = getUnitLinePrice(unit);
        if (linePrice === null) {
            unavailableModels.push(unit.model);
            row.querySelector("[data-unit-price]").textContent = "Unavailable";
            continue;
        }
        row.querySelector("[data-unit-price]").textContent = formatCurrency(linePrice);
        total += linePrice;
    }

    exportQuoteButton.disabled = !unitRows.some(row => quotedUnits[row.dataset.unitRow]) ||
        unavailableModels.length > 0;
    document.getElementById("quote-total").textContent = unavailableModels.length
        ? "Total Cost: unavailable"
        : `Total Cost: ${formatCurrency(total)}`;
    const pricingError = document.getElementById("quote-pricing-error");
    pricingError.textContent = unavailableModels.length
        ? `Pricing is unavailable for: ${unavailableModels.join(", ")}. Re-select those units or refresh the pricing data.`
        : "";
    pricingError.hidden = unavailableModels.length === 0;
    const activeUnit = Number.isInteger(activeUnitNumber) ? quotedUnits[activeUnitNumber] : null;
    if (!activeUnit) return;

    for (const [index, option] of getUnitOptions(activeUnit).entries()) {
        const listPrice = document.querySelector(`[data-option-list-price="${index}"]`);
        const netPrice = document.querySelector(`[data-option-net-price="${index}"]`);
        const uom = document.querySelector(`[data-option-uom="${index}"]`);
        if (!listPrice || !netPrice) continue;
        const optionPricing = option.optionId ? getOptionPricing(activeUnit, option.optionId) : null;
        const optionPrice = optionPricing?.price ?? 0;
        if (uom) uom.textContent = getOptionUom(activeUnit, optionPricing);
        const optionCount = option.quantity *
            (getOptionUom(activeUnit, optionPricing) === "per Cell" ? getUnitCellCount(activeUnit) : 1);
        listPrice.textContent = formatCurrency(optionPrice * optionCount);
        netPrice.textContent = formatCurrency(optionPrice * optionCount * costMultiplier);
    }

    if (usesEvaporatorOptionLayout(activeUnit)) {
        for (const [index, option] of getUnitWriteInOptions(activeUnit).entries()) {
            const netPrice = document.querySelector(`[data-write-in-net-price="${index}"]`);
            if (!netPrice) continue;
            const lineNet = option.description.trim()
                ? option.quantity * option.listPrice * costMultiplier
                : 0;
            netPrice.textContent = formatCurrency(lineNet);
        }
    }
}

const evaporatorMaterialDescriptions = {
    "SS/AL": "Stainless Steel Tube/Aluminum Fin",
    "AL/AL": "Aluminum Tube/Aluminum Fin",
    "CU/AL": "Copper Tube/Aluminum Fin",
    SS: "Stainless Steel Tube/Aluminum Fin",
    AL: "Aluminum Tube/Aluminum Fin",
    CU: "Copper Tube/Aluminum Fin",
    HDG: "Steel HDG Tube/Aluminum Fin"
};
const evaporatorDefrostDescriptions = {
    A: "A-Air Defrost",
    HGC: "HGC-Hot Gas Coil Only",
    HGS: "HGS-Hot Gas Unit (Series)",
    HGP: "HGP-Hot Gas Unit (Parallel)",
    HTS: "HTS-Hot Gas Unit (Series)",
    HTP: "HTP-Hot Gas Unit, Tube Pan (Parallel)",
    WD: "WD-Water Defrost",
    ED: "ED-Electric Defrost Coil Only",
    EDL: "EDL-Electric Defrost Coil and Drain Pan"
};
const evaporatorFeedDescriptions = {
    RB: "Recirculating Bottom Refrigerant Feed",
    RT: "Recirculating Top Refrigerant Feed",
    FL: "Flooded Refrigerant Feed",
    DX: "Direct Expansion Refrigerant Feed",
    RECIRC: "Recirculated Refrigerant Feed",
    FLOODED: "Flooded Refrigerant Feed"
};

function isEvaporatorUnit(unit) {
    return ["BTR", "STC", "CF", "FL"].includes(unit.productLine) || isDtUnit(unit) || isPcdUnit(unit);
}

// Values for the Evaporator Specification Sheet. Anything the bundled data does not
// provide is "N/A" rather than a guess.
function buildEvaporatorSpec(unit) {
    const NA = "N/A";
    const orNA = value => value === undefined || value === null || value === "" ||
        (typeof value === "number" && !Number.isFinite(value)) ? NA : value;
    const round = (value, digits) => Number.isFinite(value) ? Number(value.toFixed(digits)) : NA;
    const isBtr = unit.productLine === "BTR";
    const isStc = unit.productLine === "STC";
    const isDt = isDtUnit(unit);
    const isCf = isCfFamily(unit);
    const isPcd = isPcdUnit(unit);
    const evaporators = Number(unit.numberOfEvaporators);
    const tonsPerUnit = Number(unit.roomLoad) / evaporators;
    const ratedCapacity = Number(unit.coilCapacity);
    const targetTd = Number(unit.targetTd);

    let rating = null;
    let physical = null;
    if (isBtr) {
        const physicalModel = getBtrPhysicalModel(unit);
        rating = window.selectSgsBtrRatings?.find(row => row.model === physicalModel);
        physical = window.selectSgsBtrPhysicalSpecs?.[physicalModel];
    }
    const btrFan = isBtr ? getBtrFanSpecifications(unit) : null;
    const fanText = String(isBtr ? rating?.fans : isStc ? unit.fanHp : "");
    const fanCountFromText = /^\s*(\d+)\s*x/i.exec(fanText)?.[1];
    const fanCount = isBtr || isStc ? (fanCountFromText ? Number(fanCountFromText) : NA) : unit.fans;
    const perFanHp = isBtr ? getBtrFanMotorHpValue(unit.fanHp)
        : isStc ? getBtrFanMotorHpValue(fanText.split("x").pop())
        : isCfFamily(unit) ? Number(getEffectiveFanHp(unit)) : Number(unit.fanHp);

    const dimensions = isBtr ? (physical?.dimensionsIn
            ? [physical.dimensionsIn.length, physical.dimensionsIn.width, physical.dimensionsIn.height] : null)
        : isStc ? window.selectSgsStcDimensions?.[unit.model?.match(/^STC(\d)/)?.[1]]?.[unit.fanDiameterIn]?.[unit.rowsDeep]
        : unit.dimensionsIn;
    const airFlow = isBtr ? (unit.airFlowCfm ?? physical?.airFlowCfm) : unit.airFlowCfm;
    const faceVelocity = isBtr ? unit.faceVelocity : unit.faceVelocityFpm ?? unit.faceVelocity;
    const faceArea = isBtr ? rating?.coilFaceArea
        : isStc ? unit.faceAreaSqFt
        : isCf && Number.isFinite(airFlow) && Number.isFinite(faceVelocity) && faceVelocity > 0
            ? airFlow / faceVelocity
            : typeof unit.faceArea === "number" ? unit.faceArea : undefined;
    const rows = isBtr ? Number(unit.model?.slice(-1)) : unit.rowsDeep;
    const weight = isBtr ? physical?.shippingWeightsLb?.[unit.coilMaterial]
        : isStc ? unit.shippingWeightLb
        : isDt || isPcd ? unit.coilWeightLb
        : unit.coilMaterial === "HDG" ? unit.steelWeightLb : unit.aluminumWeightLb;
    const fanDiameter = isBtr ? btrFan?.diameterIn : isStc || isPcd ? unit.fanDiameterIn : isDt ? 22 : undefined;
    const motorRpm = isBtr ? btrFan?.speedRpm : isStc ? unit.motorRpm : isPcd ? unit.fanRpm : isDt ? 1140 : undefined;
    const tube = isPcd ? ({ C: "5/8", D: "3/4", E: "1" }[unit.tube] ?? NA)
        : isDt ? (unit.tube === "C" ? "5/8" : "3/4")
        : isCf ? (unit.tube === "E" ? "1" : "3/4") : "3/4";
    const unitType = isPcd ? unit.arrangement : isDt ? (unit.series === "DTX" ? "DTX" : "DT") : unit.productLine;
    const roomTemperature = Number(unit.roomTemperature);
    const ratedBtuhPerUnit = ratedCapacity * targetTd;
    // Fan motor for the voltage chosen at selection (PC/PF/PH units carry their own motor data).
    const motor = isPcd ? undefined
        : isBtr || isDt ? window.selectSgsEvapMotors?.find(isBtr ? "BTR" : "DT", unit.motorVoltage, perFanHp, motorRpm)
        : undefined;
    const motorFlaPerFan = isPcd ? unit.motorFlaPerFan : motor?.amps;

    return {
        designConditions: {
            roomLoad: orNA(unit.roomLoad),
            numberOfUnits: orNA(evaporators),
            roomTemperature: orNA(roomTemperature),
            targetTd: orNA(targetTd),
            coilTemperature: orNA(unit.targetCoilTemperature ?? roomTemperature - targetTd),
            refrigerant: unit.refrigerant ?? "R717",
            tonsPerUnit: round(tonsPerUnit, 2),
            btuhPerUnit: round(tonsPerUnit * 12000, 0),
            targetCoilCapacity: round(Number(unit.targetCapacity), 0),
            ratingCondition: String(unit.coilRatingCondition ?? NA).toUpperCase(),
            maxFaceVelocity: roomTemperature > 34 ? 630 : "NONE"
        },
        actual: {
            ratedCapacity: round(ratedCapacity, 0),
            btuhPerUnit: round(ratedBtuhPerUnit, 0),
            tonsTraditional: round(ratedBtuhPerUnit / 12000, 2),
            // DTM tons = (BTUH / (1 - BTUH / (2 x 60 x 0.24 x 0.083 x CFM x TD))) / 12000
            tonsDtm: (() => {
                const air = 2 * 60 * 0.24 * 0.083 * Number(airFlow) * targetTd;
                const ratio = ratedBtuhPerUnit / air;
                return Number.isFinite(ratio) && ratio < 1 ? round(ratedBtuhPerUnit / (1 - ratio) / 12000, 2) : NA;
            })(),
            esp: isCfFamily(unit) ? getUserEsp(unit) : unit.esp ?? 0,
            ...(() => {
                const fan = getFanPerformance(unit);
                return fan?.status === "ok" ? {
                    internalDrop: round(fan.internalDrop, 2),
                    totalStaticPressure: round(fan.tsp, 2),
                    fanRpm: round(fan.rpm, 0),
                    bhpPerFan: round(fan.bhpPerFan, 2)
                } : {};
            })(),
            airFlow: orNA(airFlow),
            faceVelocity: round(Number(faceVelocity), 0),
            // Moisture removed per air unit at the fixed entering relative humidity.
            ...(() => {
                const moisture = getMoistureRemoval(unit);
                return moisture ? {
                    moistureRemoval: round(moisture.poundsPerHour, 1),
                    moistureRemovalHumidity: `(${moisture.relativeHumidityPercent}% RH)`
                } : {};
            })()
        },
        coil: {
            model: isDtUnit(unit) ? getDtBaseModelNumber(unit)
                : isCfFamily(unit) ? getCfBaseModelNumber(unit)
                    : isPcd ? getPcdBaseModelNumber(unit)
                    : getEvaporatorModelNumber(unit),
            handArrangement: getHandCounts(unit)
                ? `${getHandCounts(unit).lh} LH & ${getHandCounts(unit).rh} RH`
                : undefined,
            unitType,
            tubeDiameter: tube,
            material: evaporatorMaterialDescriptions[unit.coilMaterial] ?? orNA(unit.coilMaterial),
            rows: orNA(rows),
            fpi: isBtr ? 4 : orNA(unit.finsPerInch),
            variableFpi: "NONE",
            faceArea: round(Number(faceArea), 1),
            surfaceArea: orNA(isBtr ? physical?.totalSurfaceAreaSqFt : unit.surfaceAreaSqFt),
            volume: orNA(unit.coilVolumeFt3),
            charge: isPcd ? undefined : NA,
            weight: orNA(weight),
            fanDiameter: orNA(fanDiameter),
            fanType: isPcd ? orNA(unit.fanType ?? window.selectSgsPcd?.fanType) : NA,
            fans: orNA(fanCount),
            fanHp: round(perFanHp, 3),
            motorHp: round(perFanHp, 3),
            motorRpm: orNA(motorRpm),
            motorDescription: orNA(isPcd ? unit.motorDescription : motor?.description),
            width: round(dimensions?.[1], 1),
            length: round(dimensions?.[0], 1),
            height: round(dimensions?.[2], 1)
        },
        defrost: {
            defrostType: evaporatorDefrostDescriptions[unit.defrostType] ?? orNA(unit.defrostType),
            feed: evaporatorFeedDescriptions[unit.refrigerantFeed] ?? orNA(unit.refrigerantFeed),
            hand: isPcd && getHandCounts(unit) ? `${getHandCounts(unit).lh} LH & ${getHandCounts(unit).rh} RH` : NA
        },
        electrical: isPcd || motor ? {
            voltage: orNA(unit.motorVoltage),
            flaPerFan: orNA(motorFlaPerFan),
            flaTotal: round(motorFlaPerFan * Number(fanCount), 2),
            wiring: orNA(isPcd ? unit.motorWiring : motor?.wiring)
        } : { voltage: NA, flaPerFan: NA, flaTotal: NA, wiring: NA }
    };
}

exportQuoteButton.addEventListener("click", async () => {
    try {
        const units = unitRows.flatMap(row => {
            const unit = quotedUnits[row.dataset.unitRow];
            if (!unit) return [];
            const productPricing = getProductPricing(unit);
            if (isPricedProductLine(unit) && !productPricing) {
                throw new Error(`Pricing is unavailable for model ${unit.model}.`);
            }
            return [{
                ...unit,
                unitNumber: Number(row.dataset.unitRow),
                location: row.querySelector('[data-unit-field="location"]').value,
                tag: row.querySelector('[data-unit-field="tag"]').value,
                evaporatorSpec: isEvaporatorUnit(unit) ? buildEvaporatorSpec(unit) : undefined,
                ...(isEvaporatorUnit(unit) ? {} : {
                    airFlowCfm: getCondenserAirflowCfm(unit),
                    evaporationRate: getEvaporationRate(unit) ?? undefined
                }),
                // The quote shows the model number without the hand arrangement; RH/LH counts go on the rating sheet.
                airUnitModelNumber: unit.productLine === "BTR"
                    ? getBtrAirUnitModelNumber(unit)
                    : unit.productLine === "STC"
                        ? getStcModelNumber(unit)
                        : isDtUnit(unit)
                            ? getDtBaseModelNumber(unit)
                            : isPcdUnit(unit)
                            ? getPcdBaseModelNumber(unit)
                            : isCfFamily(unit)
                            ? getCfBaseModelNumber(unit)
                            : getCondenserModelNumber(unit),
                baseNetPrice: (productPricing?.basePrice ?? (Number(unit.price) || 0)) * costMultiplier,
                cellCount: getUnitCellCount(unit),
                options: [
                    ...getUnitOptions(unit)
                        .filter(option => option.optionId)
                        .map(option => {
                            const optionPricing = getOptionPricing(unit, option.optionId);
                            if (!optionPricing) {
                                throw new Error(`Pricing is unavailable for option ${option.optionId} on model ${unit.model}.`);
                            }
                            return {
                                ...option,
                                quantity: option.quantity *
                                    getOptionQuantityMultiplier(getOptionUom(unit, optionPricing), getUnitCellCount(unit)),
                                optionId: optionPricing.label,
                                netEachPrice: optionPricing.price * costMultiplier
                            };
                        }),
                    ...(usesEvaporatorOptionLayout(unit)
                        ? getUnitWriteInOptions(unit)
                            .filter(option => option.description.trim() && option.quantity > 0)
                            .map(option => ({
                                quantity: option.quantity * getUnitCellCount(unit),
                                optionId: option.description.trim(),
                                netEachPrice: option.listPrice * costMultiplier
                            }))
                        : [])
                ]
            }];
        });
        await window.exportQuoteWorkbook({
            project: getProjectData(),
            units,
            costMultiplier
        });
        projectTreeStatus.textContent = "Excel quote exported.";
        formError.hidden = true;
    } catch (error) {
        formError.textContent = `The Excel quote could not be exported: ${error.message}`;
        formError.hidden = false;
        console.error("Could not export Excel quote.", error);
    }
});

function validateCostMultiplier() {
    const multiplier = Number(multiplierInput.value);
    const isValid = multiplierInput.value.trim() !== "" &&
        Number.isFinite(multiplier) && multiplier > 0 && multiplier <= 1;
    multiplierInput.setCustomValidity(isValid ? "" : "Enter a cost multiplier greater than 0 and no greater than 1.");
    document.getElementById("multiplier-error").textContent = isValid
        ? ""
        : "Enter a cost multiplier greater than 0 and no greater than 1.";
    document.getElementById("multiplier-error").hidden = isValid;
    multiplierInput.setAttribute("aria-invalid", String(!isValid));
    if (!isValid) return false;

    costMultiplier = multiplier;
    try {
        sessionStorage.setItem("selectsgs-cost-multiplier", String(costMultiplier));
    } catch (error) {
        formError.textContent = "Cost multiplier could not be saved in this browser. Check your browser storage settings and try again.";
        formError.hidden = false;
        console.error("Could not save cost multiplier.", error);
        return false;
    }

    if (!saveActiveProjectToTree()) return false;
    updateQuotePrices();
    return true;
}

function getProjectData() {
    return Object.fromEntries(new FormData(projectForm).entries());
}

function getUnitData() {
    return unitRows.map(row => ({
        location: row.querySelector('[data-unit-field="location"]').value,
        tag: row.querySelector('[data-unit-field="tag"]').value
    }));
}

// Creation time: stored on new projects; older projects get it from their id, which starts with the creation time in base 36.
function getProjectCreatedAt(project) {
    if (project.createdAt && !Number.isNaN(Date.parse(project.createdAt))) return project.createdAt;
    const fromId = parseInt(String(project.id ?? "").split("-")[0], 36);
    return Number.isFinite(fromId) && fromId > 946684800000 && fromId < 4102444800000
        ? new Date(fromId).toISOString()
        : new Date().toISOString();
}

function getProjectSnapshot(id = activeProjectId) {
    return {
        id,
        project: getProjectData(),
        unitRows: getUnitData(),
        quotedUnits: JSON.parse(JSON.stringify(quotedUnits)),
        costMultiplier,
        archived: projectTreeProjects.find(project => project.id === id)?.archived === true,
        createdAt: getProjectCreatedAt(projectTreeProjects.find(project => project.id === id) ?? { id }),
        updatedAt: new Date().toISOString()
    };
}

function showProjectTreeError(message, error) {
    formError.textContent = message;
    formError.hidden = false;
    console.error(message, error);
}

function saveProjectTree() {
    try {
        localStorage.setItem("selectsgs-project-tree", JSON.stringify(projectTreeProjects));
        return true;
    } catch (error) {
        showProjectTreeError("Projects could not be saved in this browser. Check your browser storage settings and try again.", error);
        return false;
    }
}

function saveActiveProjectToTree() {
    if (!activeProjectId) return true;

    const projectIndex = projectTreeProjects.findIndex(project => project.id === activeProjectId);
    if (projectIndex === -1) return true;

    projectTreeProjects[projectIndex] = getProjectSnapshot(activeProjectId);
    if (!saveProjectTree()) return false;
    renderProjectTree();
    return true;
}

function getProjectTreeName(project) {
    const projectName = typeof project.project?.projectName === "string"
        ? project.project.projectName.trim()
        : "";
    const customer = typeof project.project?.customer === "string"
        ? project.project.customer.trim()
        : "";
    if (projectName && customer) return `${projectName} — ${customer}`;
    return projectName || customer || "Untitled project";
}

function activateProject(project) {
    if (!saveProjectData()) return;

    try {
        sessionStorage.setItem("selectsgs-project", JSON.stringify(project.project || {}));
        sessionStorage.setItem("selectsgs-unit-rows", JSON.stringify(project.unitRows || []));
        sessionStorage.setItem("selectsgs-quoted-units", JSON.stringify(project.quotedUnits || {}));
        sessionStorage.setItem("selectsgs-cost-multiplier", String(project.costMultiplier ?? 0.35));
        sessionStorage.setItem("selectsgs-active-project-id", project.id);
        window.location.href = "index.html";
    } catch (error) {
        showProjectTreeError("The selected project could not be loaded in this browser. Check your browser storage settings and try again.", error);
    }
}

function renderProjectTree() {
    projectTreeList.replaceChildren();
    archivedProjectTreeList.replaceChildren();
    addToProjectTreeButton.textContent = activeProjectId
        ? "Save changes to project Tree"
        : "Add to project Tree";
    const activeProjects = projectTreeProjects.filter(project => !project.archived);
    const archivedProjects = projectTreeProjects.filter(project => project.archived);
    const activeProject = projectTreeProjects.find(project => project.id === activeProjectId);
    const activeProjectIndex = activeProjects.findIndex(project => project.id === activeProjectId);
    moveProjectUpButton.disabled = activeProjectIndex <= 0;
    moveProjectDownButton.disabled =
        activeProjectIndex < 0 || activeProjectIndex >= activeProjects.length - 1;
    archiveProjectButton.disabled = !activeProject;
    archiveProjectButton.textContent = activeProject?.archived ? "Restore" : "Archive";
    deleteProjectButton.disabled = !activeProject;
    if (archivedProjects.length === 0) {
        archivedProjectTreeToggle.setAttribute("aria-expanded", "false");
    }
    projectTreeStatus.textContent = activeProjects.length
        ? `${activeProjects.length} project${activeProjects.length === 1 ? "" : "s"}${activeProject ? " · changes save automatically" : ""}`
        : archivedProjects.length ? "No active projects." : "No projects yet. Choose New Project to start one.";
    archivedProjectTreeToggle.hidden = archivedProjects.length === 0;
    archivedProjectTreeToggle.textContent =
        `${archivedProjectTreeToggle.getAttribute("aria-expanded") === "true" ? "Hide" : "Show"} archived projects (${archivedProjects.length})`;
    archivedProjectTreeSection.hidden =
        archivedProjects.length === 0 || archivedProjectTreeToggle.getAttribute("aria-expanded") !== "true";

    for (const [projects, list] of [
        [activeProjects, projectTreeList],
        [archivedProjects, archivedProjectTreeList]
    ]) {
        for (const project of projects) {
            const projectName = getProjectTreeName(project);
            const item = document.createElement("li");
            const selectButton = document.createElement("button");
            selectButton.type = "button";
            selectButton.className = "project-tree-select";
            selectButton.setAttribute("aria-current", String(project.id === activeProjectId));
            selectButton.append(document.createTextNode(projectName));

            const metadata = document.createElement("span");
            metadata.className = "project-tree-meta";
            metadata.textContent = project.project?.quoteNumber
                ? `Quote #${project.project.quoteNumber}`
                : "Project";
            selectButton.append(metadata);
            selectButton.addEventListener("click", () => {
                if (project.id !== activeProjectId) activateProject(project);
            });
            item.append(selectButton);
            list.append(item);
        }
    }
}

function saveTreeMutation(previousProjects) {
    if (saveProjectTree()) {
        renderProjectTree();
        return true;
    }

    projectTreeProjects = previousProjects;
    renderProjectTree();
    return false;
}

function moveProject(projectId, direction) {
    const activeProjects = projectTreeProjects.filter(project => !project.archived);
    const archivedProjects = projectTreeProjects.filter(project => project.archived);
    const index = activeProjects.findIndex(project => project.id === projectId);
    const destination = index + direction;
    if (index < 0 || destination < 0 || destination >= activeProjects.length) return;

    const previousProjects = projectTreeProjects;
    [activeProjects[index], activeProjects[destination]] =
        [activeProjects[destination], activeProjects[index]];
    projectTreeProjects = [...activeProjects, ...archivedProjects];
    saveTreeMutation(previousProjects);
}

function setProjectArchived(projectId, archived) {
    const previousProjects = projectTreeProjects;
    if (!projectTreeProjects.some(item => item.id === projectId)) return;

    projectTreeProjects = projectTreeProjects.map(item =>
        item.id === projectId ? { ...item, archived } : item
    );
    projectTreeProjects = [
        ...projectTreeProjects.filter(item => !item.archived),
        ...projectTreeProjects.filter(item => item.archived)
    ];
    saveTreeMutation(previousProjects);
}

function deleteProject(project) {
    if (!window.confirm(`Permanently delete "${getProjectTreeName(project)}"?`)) return;

    const previousProjects = projectTreeProjects;
    projectTreeProjects = projectTreeProjects.filter(item => item.id !== project.id);
    if (!saveTreeMutation(previousProjects)) return;

    if (project.id === activeProjectId) {
        // Start a blank project so automatic saving does not re-add the deleted one.
        activeProjectId = null;
        try {
            for (const key of [
                "selectsgs-project",
                "selectsgs-unit-rows",
                "selectsgs-quoted-units",
                "selectsgs-cost-multiplier",
                "selectsgs-active-project-id"
            ]) {
                sessionStorage.removeItem(key);
            }
            window.location.href = "index.html";
        } catch (error) {
            showProjectTreeError("The project was deleted, but the project form could not be cleared.", error);
            renderProjectTree();
        }
    }
}

moveProjectUpButton.addEventListener("click", () => {
    if (activeProjectId) moveProject(activeProjectId, -1);
});

moveProjectDownButton.addEventListener("click", () => {
    if (activeProjectId) moveProject(activeProjectId, 1);
});

archiveProjectButton.addEventListener("click", () => {
    const project = projectTreeProjects.find(item => item.id === activeProjectId);
    if (project) setProjectArchived(project.id, !project.archived);
});

deleteProjectButton.addEventListener("click", () => {
    const project = projectTreeProjects.find(item => item.id === activeProjectId);
    if (project) deleteProject(project);
});

// ---- Open Project browser -------------------------------------------------------------------------------------------
// Lists every saved project so one can be found with filters and loaded. The rows come from getBrowsableProjects(), which is
// the single place that decides where projects are read from: today this browser's saved projects, later the shared server
// database (where an admin sees every user's projects and other users see only what their access level allows).
const openProjectDialog = document.getElementById("open-project-dialog");
const openProjectColumns = [
    { key: "lastWrite", label: "Last Write" },
    { key: "customer", label: "Customer" },
    { key: "projectName", label: "Project Name" },
    { key: "contact", label: "Contact" },
    { key: "quoteNumber", label: "Quote #" },
    { key: "preparedBy", label: "Prepared By" },
    { key: "date", label: "Date" },
    { key: "status", label: "Status" }
];
let openProjectSort = { key: "lastWrite", direction: -1 };
let openProjectSelectedId = null;
let openProjectMenu = null;

function formatLastWrite(isoText) {
    const date = new Date(isoText);
    if (Number.isNaN(date.getTime())) return "";
    const pad = number => String(number).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatCreatedDate(isoText) {
    return formatLastWrite(isoText).slice(0, 10);
}

function getBrowsableProjects() {
    return projectTreeProjects.map(project => {
        const info = project.project ?? {};
        const text = value => (typeof value === "string" ? value.trim() : "");
        return {
            id: project.id,
            source: project,
            lastWrite: formatLastWrite(project.updatedAt),
            lastWriteTime: Date.parse(project.updatedAt) || 0,
            customer: text(info.customer),
            projectName: text(info.projectName),
            contact: text(info.contact),
            quoteNumber: text(info.quoteNumber),
            preparedBy: text(info.preparedBy),
            date: formatCreatedDate(getProjectCreatedAt(project)),
            createdTime: Date.parse(getProjectCreatedAt(project)),
            status: project.archived ? "Archived" : "Active"
        };
    });
}

function closeOpenProjectMenu() {
    openProjectMenu?.remove();
    openProjectMenu = null;
}

function renderOpenProjectList() {
    closeOpenProjectMenu();
    const filters = [...document.querySelectorAll("#open-project-filters [data-filter]")]
        .map(input => [input.dataset.filter, input.value.trim().toLowerCase()])
        .filter(([, text]) => text);
    const rows = getBrowsableProjects()
        .filter(row => filters.every(([key, text]) => String(row[key]).toLowerCase().includes(text)))
        .sort((a, b) => {
            const sortKey = { lastWrite: "lastWriteTime", date: "createdTime" }[openProjectSort.key] ?? openProjectSort.key;
            const first = a[sortKey];
            const second = b[sortKey];
            const result = typeof first === "number" ? first - second : String(first).localeCompare(String(second), undefined, { numeric: true, sensitivity: "base" });
            return result * openProjectSort.direction;
        });

    const head = document.getElementById("open-project-head");
    head.replaceChildren(...openProjectColumns.map(column => {
        const cell = document.createElement("th");
        cell.scope = "col";
        cell.textContent = column.label + (openProjectSort.key === column.key ? (openProjectSort.direction > 0 ? " ▲" : " ▼") : "");
        cell.addEventListener("click", () => {
            openProjectSort = { key: column.key, direction: openProjectSort.key === column.key ? -openProjectSort.direction : 1 };
            renderOpenProjectList();
        });
        return cell;
    }));

    const body = document.getElementById("open-project-rows");
    body.replaceChildren();
    if (!rows.some(row => row.id === openProjectSelectedId)) openProjectSelectedId = null;
    for (const row of rows) {
        const tableRow = document.createElement("tr");
        tableRow.setAttribute("aria-selected", String(row.id === openProjectSelectedId));
        for (const column of openProjectColumns) {
            const cell = document.createElement("td");
            cell.textContent = row[column.key];
            tableRow.append(cell);
        }
        tableRow.addEventListener("click", () => {
            openProjectSelectedId = row.id;
            for (const other of body.children) other.setAttribute("aria-selected", String(other === tableRow));
            document.getElementById("open-project-load").disabled = false;
        });
        tableRow.addEventListener("dblclick", () => loadBrowsedProject(row.source));
        tableRow.addEventListener("contextmenu", event => {
            event.preventDefault();
            tableRow.click();
            closeOpenProjectMenu();
            const menu = document.createElement("div");
            menu.className = "open-project-menu";
            const deleteItem = document.createElement("button");
            deleteItem.type = "button";
            deleteItem.textContent = "Delete project…";
            deleteItem.addEventListener("click", () => {
                closeOpenProjectMenu();
                openProjectDialog.close();
                deleteProject(row.source);
            });
            menu.append(deleteItem);
            menu.style.left = `${event.clientX}px`;
            menu.style.top = `${event.clientY}px`;
            openProjectDialog.append(menu);
            openProjectMenu = menu;
        });
        body.append(tableRow);
    }
    document.getElementById("open-project-load").disabled = openProjectSelectedId === null;
    document.getElementById("open-project-hint").textContent = rows.length
        ? `${rows.length} project${rows.length === 1 ? "" : "s"} listed. Double-click a project to load it. Right-click a project row to optionally delete it. Click a column heading to sort.`
        : "No saved projects match.";
}

function loadBrowsedProject(project) {
    openProjectDialog.close();
    if (project.id !== activeProjectId) activateProject(project);
}

document.getElementById("open-project").addEventListener("click", () => {
    loadProjectTree();
    openProjectSelectedId = activeProjectId;
    renderOpenProjectList();
    openProjectDialog.showModal();
});
document.getElementById("open-project-filters").addEventListener("input", renderOpenProjectList);
document.getElementById("open-project-filters").addEventListener("submit", event => event.preventDefault());
document.getElementById("open-project-cancel").addEventListener("click", () => openProjectDialog.close());
document.getElementById("open-project-rebuild").addEventListener("click", () => {
    loadProjectTree();
    renderOpenProjectList();
});
document.getElementById("open-project-load").addEventListener("click", () => {
    const row = getBrowsableProjects().find(item => item.id === openProjectSelectedId);
    if (row) loadBrowsedProject(row.source);
});
openProjectDialog.addEventListener("click", event => {
    if (!event.target.closest(".open-project-menu")) closeOpenProjectMenu();
});

function loadProjectTree() {
    try {
        const savedProjects = localStorage.getItem("selectsgs-project-tree");
        if (savedProjects) {
            const parsedProjects = JSON.parse(savedProjects);
            if (!Array.isArray(parsedProjects)) {
                throw new Error("Saved project tree data is not a list.");
            }
            projectTreeProjects = parsedProjects.filter(project =>
                project && typeof project.id === "string" && project.project && typeof project.project === "object"
            ).map(project => ({ ...project, archived: project.archived === true }));
        }
    } catch (error) {
        showProjectTreeError("The Project Tree could not be loaded from this browser.", error);
    }

    renderProjectTree();
}

archivedProjectTreeToggle.addEventListener("click", () => {
    const isExpanded = archivedProjectTreeToggle.getAttribute("aria-expanded") === "true";
    archivedProjectTreeToggle.setAttribute("aria-expanded", String(!isExpanded));
    renderProjectTree();
});

function saveProjectData() {
    try {
        sessionStorage.setItem("selectsgs-project", JSON.stringify(getProjectData()));
        sessionStorage.setItem("selectsgs-unit-rows", JSON.stringify(getUnitData()));
    } catch (error) {
        formError.textContent = "Project information could not be saved in this browser. Check your browser storage settings and try again.";
        formError.hidden = false;
        console.error("Could not save project information.", error);
        return false;
    }

    formError.hidden = true;
    return saveActiveProjectToTree();
}

// Ten line items show at once without scrolling; the box is sized from the real row heights, and more rows scroll.
const unitTableWrapper = document.querySelector(".unit-table-wrapper");
const visibleUnitRowCount = 10;
function sizeUnitScroll() {
    if (unitList.hidden || unitRows.length <= visibleUnitRowCount) {
        unitTableWrapper.style.maxHeight = "";
        return;
    }
    const headerHeight = unitTableWrapper.querySelector("thead").offsetHeight;
    const rowsHeight = unitRows.slice(0, visibleUnitRowCount).reduce((sum, row) => sum + row.offsetHeight, 0);
    unitTableWrapper.style.maxHeight = `${headerHeight + rowsHeight + 2}px`;
}
window.addEventListener("resize", sizeUnitScroll);

function updateUnitList() {
    const projectIsValid = projectForm.checkValidity();
    unitList.hidden = !projectIsValid;
    sizeUnitScroll();
    document.getElementById("unit-details").hidden = !projectIsValid;
    optionsPanel.hidden = !projectIsValid ||
        !Number.isInteger(activeUnitNumber) ||
        !quotedUnits[activeUnitNumber];
}

syncUnitRows();

try {
    activeProjectId = sessionStorage.getItem("selectsgs-active-project-id");
    const savedProject = sessionStorage.getItem("selectsgs-project");
    if (savedProject) {
        const project = JSON.parse(savedProject);
        for (const field of projectFields) {
            if (Object.hasOwn(project, field.name)) {
                field.value = project[field.name];
            }
        }
    }

    const savedUnitRows = sessionStorage.getItem("selectsgs-unit-rows");
    if (savedUnitRows) {
        const unitData = JSON.parse(savedUnitRows);
        if (Array.isArray(unitData)) {
            // Create enough rows for every saved line item plus one empty row.
            const savedExtent = Math.max(
                0,
                ...unitData.flatMap((savedRow, index) =>
                    savedRow && (savedRow.location || savedRow.tag) ? [index + 1] : []),
                ...Object.keys(JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}")).map(Number)
                    .filter(Number.isInteger)
            );
            syncUnitRows(savedExtent + 1);
            unitRows.forEach((row, index) => {
                const savedRow = unitData[index];
                if (!savedRow || typeof savedRow !== "object") return;
                row.querySelector('[data-unit-field="location"]').value = savedRow.location ?? "";
                row.querySelector('[data-unit-field="tag"]').value = savedRow.tag ?? "";
            });
        }
    }

    const savedQuotedUnits = JSON.parse(sessionStorage.getItem("selectsgs-quoted-units") || "{}");
    if (savedQuotedUnits && typeof savedQuotedUnits === "object" && !Array.isArray(savedQuotedUnits)) {
        quotedUnits = Object.fromEntries(Object.entries(savedQuotedUnits).map(([unitNumber, unit]) => [
            unitNumber,
            unit && typeof unit === "object" ? addEngineeringDetails(unit) : unit
        ]));
    }
    const savedMultiplier = Number(sessionStorage.getItem("selectsgs-cost-multiplier"));
    if (Number.isFinite(savedMultiplier) && savedMultiplier > 0 && savedMultiplier <= 1) {
        costMultiplier = savedMultiplier;
        multiplierInput.value = String(savedMultiplier);
    }
} catch (error) {
    formError.textContent = "Saved project information could not be loaded. You can still enter the details again.";
    formError.hidden = false;
    console.error("Could not load saved project information.", error);
}

loadProjectTree();
saveActiveProjectToTree();
if (!activeProjectId && projectForm.checkValidity()) createProjectInTree();

function createProjectInTree() {
    const project = getProjectSnapshot();
    project.id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    projectTreeProjects.unshift(project);
    if (!saveProjectTree()) {
        projectTreeProjects.shift();
        return false;
    }

    try {
        sessionStorage.setItem("selectsgs-active-project-id", project.id);
        activeProjectId = project.id;
    } catch (error) {
        showProjectTreeError("The project was added, but the active project could not be remembered in this browser.", error);
    }
    renderProjectTree();
    return true;
}

// Automatic saving: once the required project fields are complete, the project is added to the
// project tree on its own; from then on every change is saved to it (see saveActiveProjectToTree).
function autoSaveProject() {
    if (!saveProjectData()) return false;
    if (!activeProjectId && projectForm.checkValidity()) return createProjectInTree();
    return true;
}

addToProjectTreeButton.addEventListener("click", () => {
    if (!saveProjectData()) return;

    if (activeProjectId) {
        projectTreeStatus.textContent = "Project changes saved.";
        return;
    }

    createProjectInTree();
});

newProjectButton.addEventListener("click", () => {
    if (!saveProjectData()) return;

    try {
        for (const key of [
            "selectsgs-project",
            "selectsgs-unit-rows",
            "selectsgs-quoted-units",
            "selectsgs-cost-multiplier",
            "selectsgs-active-project-id"
        ]) {
            sessionStorage.removeItem(key);
        }
        window.location.href = "index.html";
    } catch (error) {
        showProjectTreeError("A new project could not be started in this browser.", error);
    }
});

for (const field of projectFields) {
    field.addEventListener("input", () => {
        autoSaveProject();
        updateUnitList();
    });
    field.addEventListener("change", () => {
        autoSaveProject();
        updateUnitList();
    });
}

function createUnitRow(unitNumber) {
    const row = document.createElement("tr");
    row.dataset.unitRow = String(unitNumber);
    row.innerHTML = `<th scope="row">${unitNumber}</th><td><input data-unit-field="location" aria-label="Location for unit ${unitNumber}"></td><td><input data-unit-field="tag" aria-label="Unit tag for unit ${unitNumber}"></td><td><button class="select-unit" type="button">Click to Select</button></td><td data-unit-price>—</td>`;
    unitRowsBody.append(row);
    unitRows.push(row);
    row.setAttribute("aria-selected", String(Number(activeUnitNumber) === unitNumber));
    const quotedUnit = quotedUnits[unitNumber];
    if (quotedUnit) {
        row.querySelector(".select-unit").textContent = getUnitProductFamily(quotedUnit);
    }
    wireUnitRow(row);
    return row;
}

function unitRowIsFilled(row) {
    return Boolean(quotedUnits[row.dataset.unitRow]) ||
        row.querySelector('[data-unit-field="location"]').value.trim() !== "" ||
        row.querySelector('[data-unit-field="tag"]').value.trim() !== "";
}

// Shows ten line items by default. Another row is added only once every shown row is filled,
// and unused trailing rows beyond the default ten are removed again.
function syncUnitRows(minimumCount = 0) {
    let lastFilled = 0;
    unitRows.forEach((row, index) => {
        if (unitRowIsFilled(row)) lastFilled = index + 1;
    });
    const target = Math.min(maxUnitRowCount, Math.max(defaultUnitRowCount, lastFilled + 1, minimumCount));
    while (unitRows.length < target) createUnitRow(unitRows.length + 1);
    while (unitRows.length > target) unitRows.pop().remove();
}

// Drag and drop reordering: drag a line item by its number cell and drop it on another row.
let draggedUnitNumber = null;

function moveLineItem(fromNumber, toNumber) {
    const fromRow = unitRows[fromNumber - 1];
    if (!fromRow || !unitRowIsFilled(fromRow)) return;

    // Only filled rows are reordered and the list stays packed: empty rows always end up at the bottom,
    // and dropping on an empty row moves the item to the end of the filled rows.
    const slots = unitRows.map(row => {
        const unit = quotedUnits[row.dataset.unitRow];
        return {
            filled: unitRowIsFilled(row),
            unit: unit ? JSON.parse(JSON.stringify(unit)) : null,
            location: row.querySelector('[data-unit-field="location"]').value,
            tag: row.querySelector('[data-unit-field="tag"]').value
        };
    });
    const filledSlots = slots.filter(slot => slot.filled);
    const fromIndex = slots.slice(0, fromNumber - 1).filter(slot => slot.filled).length;
    const toIndex = Math.min(toNumber - 1, filledSlots.length - 1);
    if (fromIndex === toIndex) return;
    const [moved] = filledSlots.splice(fromIndex, 1);
    filledSlots.splice(toIndex, 0, moved);
    const emptySlot = { filled: false, unit: null, location: "", tag: "" };
    const ordered = unitRows.map((row, index) => filledSlots[index] ?? emptySlot);

    quotedUnits = {};
    ordered.forEach((slot, index) => {
        const row = unitRows[index];
        const unitNumber = Number(row.dataset.unitRow);
        row.querySelector('[data-unit-field="location"]').value = slot.location;
        row.querySelector('[data-unit-field="tag"]').value = slot.tag;
        if (slot.unit) {
            slot.unit.unitNumber = unitNumber;
            slot.unit.location = slot.location;
            slot.unit.tag = slot.tag;
            quotedUnits[unitNumber] = slot.unit;
            row.querySelector(".select-unit").textContent = getUnitProductFamily(slot.unit);
        } else {
            row.querySelector(".select-unit").textContent = "Click to Select";
        }
    });

    if (!saveQuotedUnits()) return;
    selectLineItem(toIndex + 1);
    updateQuotePrices();
}

function wireRowDragAndDrop(row) {
    const handle = row.querySelector("th");
    handle.draggable = true;
    handle.title = "Drag to reorder";
    handle.style.cursor = "grab";
    handle.addEventListener("dragstart", event => {
        const unitNumber = Number(row.dataset.unitRow);
        if (!unitRowIsFilled(row)) {
            event.preventDefault();
            return;
        }
        draggedUnitNumber = unitNumber;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(unitNumber));
        row.style.opacity = "0.5";
    });
    handle.addEventListener("dragend", () => {
        draggedUnitNumber = null;
        row.style.opacity = "";
        for (const item of unitRows) item.style.outline = "";
    });
    row.addEventListener("dragover", event => {
        if (draggedUnitNumber === null) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        row.style.outline = "2px solid #00529b";
    });
    row.addEventListener("dragleave", () => {
        row.style.outline = "";
    });
    row.addEventListener("drop", event => {
        if (draggedUnitNumber === null) return;
        event.preventDefault();
        row.style.outline = "";
        const from = draggedUnitNumber;
        draggedUnitNumber = null;
        moveLineItem(from, Number(row.dataset.unitRow));
    });
}

function wireUnitRow(row) {
    const unitNumber = row.dataset.unitRow;
    wireRowDragAndDrop(row);
    row.addEventListener("click", event => {
        if (event.target.closest("button")) return;
        selectLineItem(unitNumber);
    });

    for (const field of row.querySelectorAll("[data-unit-field]")) {
        field.addEventListener("focus", () => {
            selectLineItem(unitNumber);
        });
        field.addEventListener("input", () => {
            saveProjectData();
            syncUnitRows();
            if (Number(activeUnitNumber) === Number(unitNumber)) renderUnitDetails(unitNumber);
        });
        field.addEventListener("change", () => {
            saveProjectData();
            if (Number(activeUnitNumber) === Number(unitNumber)) renderUnitDetails(unitNumber);
        });
    }

    row.querySelector(".select-unit").addEventListener("click", () => {
        if (!projectForm.checkValidity()) {
            updateUnitList();
            return;
        }
        if (!saveProjectData()) return;

        const unitNumber = row.dataset.unitRow;
        window.location.href = `unit-selection.html?unit=${unitNumber}`;
    });
}

unitRows.forEach(row => {
    row.setAttribute("aria-selected", "false");
    const quotedUnit = quotedUnits[row.dataset.unitRow];
    if (quotedUnit) row.querySelector(".select-unit").textContent = getUnitProductFamily(quotedUnit);
});

copyLineItemButton.addEventListener("click", copySelectedLineItem);
editLineItemButton.addEventListener("click", editSelectedLineItem);
deleteLineItemButton.addEventListener("click", deleteSelectedLineItem);

updateQuotePrices();
loadPcdPricingForQuote();

multiplierInput.addEventListener("input", validateCostMultiplier);
multiplierInput.addEventListener("change", validateCostMultiplier);

function updateWriteInOptionFromInput(input, reportInvalid) {
    if (!Number.isInteger(activeUnitNumber) || !quotedUnits[activeUnitNumber]) return false;
    if (input.type === "number") {
        const isValid = input.checkValidity() && Number.isFinite(Number(input.value)) && Number(input.value) >= 0;
        input.setCustomValidity(isValid ? "" : "Enter a non-negative number.");
        if (!isValid) {
            if (reportInvalid) input.reportValidity();
            return false;
        }
    }

    const option = getUnitWriteInOptions(quotedUnits[activeUnitNumber])[Number(input.dataset.writeInIndex)];
    if (input.dataset.writeInField === "description") option.description = input.value;
    else if (input.dataset.writeInField === "quantity") option.quantity = Number(input.value);
    else option.listPrice = Number(input.value);
    saveQuotedUnits();
    updateQuotePrices();
    return true;
}

optionsPanel.addEventListener("input", event => {
    const writeInInput = event.target.closest("[data-write-in-field]");
    if (writeInInput) {
        setTimeout(refreshOptionGrips, 0);
        updateWriteInOptionFromInput(writeInInput, false);
        return;
    }

    const quantityInput = event.target.closest("[data-option-quantity]");
    if (!quantityInput || !Number.isInteger(activeUnitNumber) || !quotedUnits[activeUnitNumber]) return;

    const quantity = Number(quantityInput.value);
    const index = Number(quantityInput.dataset.optionQuantity);
    if (hasLockedSecondOption(quotedUnits[activeUnitNumber]) && index === 1) return;
    const isValid = Number.isInteger(quantity) && quantity >= 1;
    quantityInput.setCustomValidity(isValid ? "" : "Enter a quantity of at least 1.");
    if (!isValid) return;

    getUnitOptions(quotedUnits[activeUnitNumber])[index].quantity = quantity;
    saveQuotedUnits();
    updateQuotePrices();
});

optionsPanel.addEventListener("change", event => {
    const writeInInput = event.target.closest("[data-write-in-field]");
    if (writeInInput) {
        updateWriteInOptionFromInput(writeInInput, true);
        return;
    }

    const select = event.target.closest("[data-option-select]");
    if (select && Number.isInteger(activeUnitNumber) && quotedUnits[activeUnitNumber]) {
        const index = Number(select.dataset.optionSelect);
        const activeUnit = quotedUnits[activeUnitNumber];
        if (hasLockedSecondOption(activeUnit) && index === 1) return;
        const options = getUnitOptions(activeUnit);
        if (select.value === deselectOptionValue) {
            if (usesEvaporatorOptionLayout(activeUnit)) {
                if (index === 0) {
                    options[0].optionId = "";
                    options[0].quantity = 1;
                } else {
                    const selectedOptions = options.slice(1).filter((option, optionIndex) =>
                        optionIndex !== index - 1 && option.optionId
                    );
                    options.splice(
                        0,
                        options.length,
                        options[0],
                        ...selectedOptions,
                        ...Array.from({ length: getUnitOptionLineCount(activeUnit) - selectedOptions.length - 1 }, () => ({
                            optionId: "",
                            quantity: 1
                        }))
                    );
                }
            } else {
                const selectedOptions = options.filter((option, optionIndex) =>
                    optionIndex !== index && option.optionId
                );
                options.splice(
                    0,
                    options.length,
                    ...selectedOptions,
                    ...Array.from({ length: getUnitOptionLineCount(activeUnit) - selectedOptions.length }, () => ({
                        optionId: "",
                        quantity: 1
                    }))
                );
            }
            renderOptionRows(options, activeUnit);
            if (usesEvaporatorOptionLayout(activeUnit) && index === 0) {
                drainPanRows.querySelector('[data-option-select="0"]')?.focus();
            } else {
                const focusIndex = usesEvaporatorOptionLayout(activeUnit)
                    ? Math.min(index, getUnitOptionLineCount(activeUnit) - 1)
                    : Math.min(index, options.length - 1);
                optionRows.querySelector(`[data-option-select="${focusIndex}"]`)?.focus();
            }
        } else {
            options[index].optionId = select.value;
            if (isPcdUnit(activeUnit) && index === 0) {
                // The PC/PF/PH option list depends on the drain pan, so drop options the new pan no longer allows.
                renderOptionRows(getUnitOptions(activeUnit), activeUnit);
                drainPanRows.querySelector('[data-option-select="0"]')?.focus();
            }
        }
        if (usesEvaporatorOptionLayout(activeUnit) && (index === 0 || isCfFamily(activeUnit) || isDtUnit(activeUnit))) {
            const handModelBoxes = document.querySelectorAll("#unit-details-list .hand-count-editor strong[data-hand]");
            if (handModelBoxes.length) {
                // Both the RH and LH model numbers follow the selected options.
                const baseModel = isDtUnit(activeUnit) ? getDtBaseModelNumber(activeUnit)
                    : isPcdUnit(activeUnit) ? getPcdBaseModelNumber(activeUnit) : getCfBaseModelNumber(activeUnit);
                for (const box of handModelBoxes) {
                    box.textContent = baseModel === "Unavailable" ? baseModel : `${baseModel}-${box.dataset.hand}`;
                }
            } else {
                const modelValue = document.querySelector("#unit-details-list .unit-detail-model strong");
                if (modelValue) {
                    modelValue.textContent = getEvaporatorModelNumber(activeUnit);
                }
            }
        }
        saveQuotedUnits();
        if (syncOptionRows(activeUnit)) {
            optionRows.querySelector(`[data-option-select="${index}"]`)?.focus({ preventScroll: true });
        }
        updateQuotePrices();
        refreshOptionGrips();
        return;
    }

    const quantityInput = event.target.closest("[data-option-quantity]");
    if (!quantityInput) return;
    const quantity = Number(quantityInput.value);
    if (!Number.isInteger(quantity) || quantity < 1) {
        quantityInput.reportValidity();
        return;
    }
    quantityInput.value = String(quantity);
});

validateCostMultiplier();

if (activeUnitNumber) {
    selectLineItem(activeUnitNumber);
}

updateUnitList();
