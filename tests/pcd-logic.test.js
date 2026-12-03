const test = require("node:test");
const assert = require("node:assert/strict");
const { loadBrowserScripts } = require("./helpers");

const load = () => loadBrowserScripts(
    "pcd-capacity-factors.js", "pcd-logic.js",
    "pcd-ratings-pc.js", "pcd-ratings-pf.js", "pcd-ratings-ph.js",
    "pcd-pricing-pc.js", "pcd-pricing-pf.js", "pcd-pricing-ph.js"
);

test("every rated PC/PF/PH coil has a base price for at least one defrost type", () => {
    const w = load();
    for (const arrangement of ["PC", "PF", "PH"]) {
        const ratings = w.selectSgsPcdRatings[arrangement];
        const pricing = w.selectSgsPcdPricing[arrangement];
        const modelIndex = ratings.coilColumns.indexOf("priceModel");
        for (const coil of ratings.coils) {
            const model = pricing.models[coil[modelIndex]];
            assert.ok(model, `${arrangement} ${coil[modelIndex]} has no price model`);
            assert.ok(Object.values(model.base).some(price => price > 0), `${coil[modelIndex]} has no base price`);
        }
    }
});

test("rated units reference existing coils", () => {
    const w = load();
    for (const arrangement of ["PC", "PF", "PH"]) {
        const { coils, units } = w.selectSgsPcdRatings[arrangement];
        for (const unit of units) assert.ok(unit[0] >= 0 && unit[0] < coils.length);
    }
});

test("capacity factors follow the catalog correction table", () => {
    const w = load();
    const factors = w.selectSgsPcdCapacityFactors;
    const f = (overrides, rowsDeep = 6) => w.selectSgsPcd.getCapacityFactor(factors, {
        material: "A", refrigerant: "R717", refrigerantFeed: "RB", rowsDeep, coilTemperature: 10, ...overrides
    });
    const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
    near(f({}), 1);                                                  // published base
    near(f({ refrigerantFeed: "DX" }), 0.83);
    near(f({ material: "S" }), 0.885);
    near(f({ refrigerant: "R22" }, 8), 0.901);
    near(f({ refrigerantFeed: "DX", material: "S", refrigerant: "R404A" }, 12), 0.86 * 0.926 * 0.926);
    near(f({ coilTemperature: 25 }, 4), 1.13);                       // wet coil
    near(f({ coilTemperature: 25, refrigerantFeed: "DX" }, 10), 0.85 * 1.08);
    near(f({ refrigerantFeed: "DX", coilTemperature: -30 }), 0.83 * 0.9);
    near(f({ refrigerantFeed: "DX", coilTemperature: -35 }), 0.83 * 0.85);   // linear interpolation, as in the catalog example
    near(f({ refrigerantFeed: "DX", coilTemperature: -50 }), 0.83 * 0.7);
    near(f({ refrigerantFeed: "RB", coilTemperature: -40 }), 1);     // the low suction adjustment is for DX only
    assert.equal(f({ coilTemperature: -51 }), undefined);
    assert.equal(f({ coilTemperature: 61 }), undefined);
    assert.equal(f({}, 5), undefined);
});

test("allowed combinations use the old program's index format", () => {
    const w = load();
    const { allowed } = w.selectSgsPcdRatings.PC;
    assert.ok(allowed.every(entry => entry.split("|").length === 8));
    assert.ok(allowed.includes("PCC|B|A|10|NON|DX|AIR|36"));
});

test("minimum room temperature comes from the allowed combinations", () => {
    const w = load();
    const index = w.selectSgsPcd.createAllowedIndex(w.selectSgsPcdRatings.PC.allowed);
    const combo = { model: "PCC", material: "B", refrigerant: "R717", rowsDeep: 10, reheatCode: "", refrigerantFeed: "DX", defrostType: "A" };
    assert.equal(w.selectSgsPcd.getMinimumRoomTemperature(index, combo), 36);
    assert.equal(w.selectSgsPcd.getMinimumRoomTemperature(index, { ...combo, model: "XXX" }), undefined);
});

test("drain pan options are free of charge only for the first pan and sorted by sequence", () => {
    const w = load();
    const unit = { priceModel: "PCDA4-4064", defrostType: "HGS", refrigerantFeed: "RB", coilMaterial: "AL", fanHp: 3, fanRpm: 1750, reheatCoil: "NONE", arrangement: "PC" };
    const options = w.selectSgsPcd.getOptions(w.selectSgsPcdPricing.PC, unit, null);
    const seqs = options.map(option => option.seq);
    assert.deepEqual(Array.from(seqs), Array.from(seqs).sort((a, b) => a - b));
    const pans = options.filter(option => option.pan);
    assert.ok(pans.length >= 2);
    assert.equal(pans[0].price, 0);
    assert.ok(pans.slice(1).every(option => option.price > 0));
    assert.ok(options.every(option => w.selectSgsPcd.isPanOptionId(option.id) === Boolean(option.pan)));
});

test("a full coverage pan switches heat tape to the full coverage variant", () => {
    const w = load();
    const unit = { priceModel: "PCDA4-4064", defrostType: "HGS", refrigerantFeed: "RB", coilMaterial: "AL", fanHp: 3, fanRpm: 1750, reheatCoil: "NONE", arrangement: "PC" };
    const ids = pan => w.selectSgsPcd.getOptions(w.selectSgsPcdPricing.PC, unit, pan).map(option => option.id);
    assert.ok(ids("StdPan_SS_HGP_HGS_HTP_HTS").includes("65:StdPan_HeatTape_115"));
    assert.ok(!ids("FCPan_SS_HGP_HGS_HTP_HTS").includes("65:StdPan_HeatTape_115"));
    assert.ok(ids("FCPan_SS_HGP_HGS_HTP_HTS").includes("67:FCPan_HeatTape_115"));
});

test("model number follows the PC/PF/PH naming format", () => {
    const { getModelNumber } = load().selectSgsPcd;
    const unit = { priceModel: "PCDA4-4064", refrigerant: "R717", fanRpm: 1750, fanHp: 3, refrigerantFeed: "RB", defrostType: "HGS", reheatCoil: "" };
    assert.equal(getModelNumber(unit, null), "PCDA4H-406-4-3-RBA-HGS");
    assert.equal(getModelNumber({ ...unit, priceModel: "PCDA4-40104", fanHp: 1.5 }, null), "PCDA4H-4010-4-1.5-RBA-HGS");
    assert.equal(getModelNumber({ ...unit, defrostType: "ED" }, "StdPan_SS_IA_IHGC_IED"), "PCDA4H-406-4-3-RBA-IED");
});

test("fan motors are found by voltage, HP and speed and carry their type and wiring", () => {
    const w = loadBrowserScripts("evap-motor-data.js", "evap-motors.js", "pcd-logic.js");
    const motor = w.selectSgsPcd.getMotor("PC", "460/3/60", 3, 1750);
    assert.equal(motor.amps, 4.2);
    assert.equal(motor.description, "High Efficiency TEFC Inverter Duty Motors");
    assert.equal(motor.wiring, "Motor wired to Junction Box");
    assert.equal(w.selectSgsPcd.getMotor("PC", "380/3/60", 3, 1750), undefined);
});

test("only voltages that have a motor for the selected unit are offered", () => {
    const { selectSgsEvapMotors: motors } = loadBrowserScripts("evap-motor-data.js", "evap-motors.js");
    assert.deepEqual(Array.from(motors.availableVoltages("PC", 3, 1750)), ["208/3/60", "230/3/60", "460/3/60", "575/3/60"]);
    assert.deepEqual(Array.from(motors.availableVoltages("BTR", 1 / 6)), ["115/1/60", "208/1/60", "230/1/60"]);
    assert.equal(motors.find("DT", "208/3/60", 0.3333).amps, 1.1);
    assert.equal(motors.find("DT", "208/3/60", 0.3333).wiring, "Motor wired to a Non Fuse Disconnect");
});
