const test = require("node:test");
const assert = require("node:assert/strict");
const { loadBrowserScripts } = require("./helpers");

const { calculate } = loadBrowserScripts("evaporation-rate.js").selectSgsEvaporationRate;
// IEC-B-1012-AAB: one cell at its rating point (3,875.6 MBH, 43,874 CFM, 78 F wet bulb).
const cell = { wetBulbF: 78, heatRejectionMbh: 3875.6, airflowCfm: 43874 };
const hfg = 1040; // BTU/lb, latent heat of water near condenser conditions

test("rejects missing, non-positive or out-of-range inputs", () => {
    assert.equal(calculate({ ...cell, wetBulbF: NaN }), null);
    assert.equal(calculate({ ...cell, heatRejectionMbh: 0 }), null);
    assert.equal(calculate({ ...cell, airflowCfm: -1 }), null);
    assert.equal(calculate({ ...cell, wetBulbF: 20 }), null);
    assert.equal(calculate({ ...cell, wetBulbF: 110 }), null);
});

test("GPM and gal/hr agree", () => {
    const result = calculate(cell);
    assert.ok(Math.abs(result.gallonsPerMinute * 60 - result.gallonsPerHour) < 1e-9);
});

test("water evaporated is most, but not more, of the heat rejected (energy balance)", () => {
    for (const wetBulbF of [50, 65, 78, 82]) {
        const { gallonsPerHour } = calculate({ ...cell, wetBulbF });
        const latentFraction = gallonsPerHour * 8.34 * hfg / (cell.heatRejectionMbh * 1000);
        assert.ok(latentFraction > 0.75 && latentFraction < 1.0, `${wetBulbF} F wet bulb: latent fraction ${latentFraction}`);
    }
});

test("hotter wet bulb means more of the heat leaves as water", () => {
    const cool = calculate({ ...cell, wetBulbF: 50 }).gallonsPerHour;
    const hot = calculate({ ...cell, wetBulbF: 82 }).gallonsPerHour;
    assert.ok(hot > cool);
});

test("evaporation scales with the number of cells (heat and airflow together)", () => {
    const one = calculate(cell).gallonsPerHour;
    const four = calculate({ ...cell, heatRejectionMbh: cell.heatRejectionMbh * 4, airflowCfm: cell.airflowCfm * 4 }).gallonsPerHour;
    assert.ok(Math.abs(four / one - 4) < 1e-6);
});

test("leaving air is saturated, warmer than the wet bulb, and the assumed dry bulb is reported", () => {
    const result = calculate(cell);
    assert.ok(result.leavingTemperatureF > 78 && result.leavingTemperatureF < 110);
    assert.equal(result.assumedDryBulbF, 78 + loadBrowserScripts("evaporation-rate.js").selectSgsEvaporationRate.assumedDryBulbSpreadF);
});

test("pinned regression value (IEC-B-1012-AAB, 78 F wet bulb)", () => {
    assert.ok(Math.abs(calculate(cell).gallonsPerHour - 414) < 2);
});
