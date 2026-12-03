const test = require("node:test");
const assert = require("node:assert/strict");
const { loadBrowserScripts } = require("./helpers");

const { calculate } = loadBrowserScripts("moisture-removal.js").selectSgsMoistureRemoval;
const base = { dryBulbF: 35, airflowCfm: 10000, capacityBtuh: 80000 };

test("rejects missing or non-positive inputs", () => {
    assert.equal(calculate({ ...base, dryBulbF: NaN }), null);
    assert.equal(calculate({ ...base, airflowCfm: 0 }), null);
    assert.equal(calculate({ ...base, capacityBtuh: 0 }), null);
    assert.equal(calculate({ ...base, capacityBtuh: undefined }), null);
});

test("uses 75% RH by default and reports it", () => {
    assert.equal(calculate(base).relativeHumidityPercent, 75);
});

test("leaving air temperature is entering minus capacity / (1.07 x CFM)", () => {
    const result = calculate(base);
    assert.ok(Math.abs(result.leavingTemperatureF - (35 - 80000 / (1.07 * 10000))) < 1e-9);
});

test("no condensation when the air is barely cooled, and removal grows with capacity", () => {
    assert.equal(calculate({ ...base, capacityBtuh: 20000 }).poundsPerHour, 0);
    let previous = 0;
    for (const capacityBtuh of [60000, 80000, 100000, 130000]) {
        const { poundsPerHour } = calculate({ ...base, capacityBtuh });
        assert.ok(poundsPerHour >= previous, `removal should not fall as capacity rises (${capacityBtuh})`);
        previous = poundsPerHour;
    }
    assert.ok(previous > 0);
});

test("a more humid room removes at least as much water at the same capacity", () => {
    const humid = calculate({ ...base, capacityBtuh: 110000, relativeHumidityPercent: 90 }).poundsPerHour;
    const dry = calculate({ ...base, capacityBtuh: 110000, relativeHumidityPercent: 50 }).poundsPerHour;
    assert.ok(humid >= dry);
});

test("pinned regression value (35 F room, 10,000 CFM, 110,000 BTUH)", () => {
    const { poundsPerHour } = calculate({ ...base, capacityBtuh: 110000 });
    assert.ok(Math.abs(poundsPerHour - 28.35) < 0.05, `got ${poundsPerHour}`);
});
