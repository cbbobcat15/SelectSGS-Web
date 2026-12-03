const test = require("node:test");
const assert = require("node:assert/strict");
const { loadBrowserScripts } = require("./helpers");

const w = loadBrowserScripts("cf-ratings.js", "cf-fan-data.js", "fl-ratings.js", "fl-fan-data.js", "fan-performance.js");
const { calculate } = w.selectSgsFanPerformance;
const unit = { ...w.selectSgsCfRatings.find(rating => rating.model === "1F-096"), productLine: "CF", coilRatingCondition: "FROSTED" };

test("total static pressure is the internal drop (frosted +25%) plus the external static pressure", () => {
    const result = calculate(unit, 0.5);
    assert.equal(result.status, "ok");
    assert.ok(Math.abs(result.internalDrop - result.internalDry * 1.25) < 1e-9);
    assert.ok(Math.abs(result.tsp - (result.internalDrop + 0.5)) < 1e-9);
});

test("a wet coil uses the 10% factor", () => {
    const result = calculate({ ...unit, coilRatingCondition: "WET" }, 0);
    assert.equal(result.internalFactor, 1.1);
});

test("more external static pressure needs more fan speed and power", () => {
    const low = calculate(unit, 0.25);
    const high = calculate(unit, 1.0);
    assert.ok(high.rpm > low.rpm);
    assert.ok(high.bhpTotal > low.bhpTotal);
});

test("per-fan bhp is the whole-unit table bhp divided by the number of fans", () => {
    const multiFan = w.selectSgsCfRatings.find(rating => rating.fans === 2);
    const result = calculate({ ...multiFan, productLine: "CF", coilRatingCondition: "FROSTED" }, 0.25);
    assert.equal(result.status, "ok");
    assert.ok(Math.abs(result.bhpPerFan * 2 - result.bhpTotal) < 1e-9);
});

test("over-motor flag is true only when required bhp exceeds the installed motor hp", () => {
    const result = calculate(unit, 0.5);
    assert.equal(result.overMotor, result.bhpTotal > result.motorHpTotal + 1e-9);
    const bigMotor = calculate({ ...unit, fanHp: 50 }, 0.5);
    assert.equal(bigMotor.overMotor, false);
});

test("returns null for missing inputs and a status for out-of-table cases", () => {
    assert.equal(calculate(unit, NaN), null);
    assert.equal(calculate({ ...unit, airFlowCfm: undefined }, 0), null);
    assert.equal(calculate({ ...unit, rowsDeep: 99 }, 0).status, "no-internal-data");
});

test("FL uses the FL fan data", () => {
    const flUnit = { ...w.selectSgsFlRatings[0], productLine: "FL", coilRatingCondition: "FROSTED" };
    assert.equal(calculate(flUnit, 0.25).status, "ok");
});

test("every CF and FL rating has an internal pressure drop and a fan table, and calculates at its rated ESP", () => {
    for (const [productLine, ratings] of [["CF", w.selectSgsCfRatings], ["FL", w.selectSgsFlRatings]]) {
        for (const rating of ratings) {
            const result = calculate({ ...rating, productLine, coilRatingCondition: "FROSTED" }, rating.esp);
            assert.notEqual(result?.status, "no-internal-data", `${productLine} ${rating.model} internal pressure data`);
            assert.notEqual(result?.status, "no-fan-data", `${productLine} ${rating.model} fan table`);
        }
    }
});
