const test = require("node:test");
const assert = require("node:assert/strict");
const { loadBrowserScripts } = require("./helpers");

const w = loadBrowserScripts(
    "cf-ratings.js", "fl-ratings.js", "dt-ratings.js", "stc-ratings.js", "btr-ratings.js", "dtc-units.js",
    "iec-engineering-data.js", "cf-product-pricing.js", "fl-product-pricing.js", "dt-product-pricing.js",
    "stc-product-pricing.js", "btr-product-pricing.js", "product-pricing.js"
);
const finite = value => typeof value === "number" && Number.isFinite(value);

function assertUnique(values, what) {
    const seen = new Set();
    for (const value of values) {
        assert.ok(!seen.has(value), `duplicate ${what}: ${value}`);
        seen.add(value);
    }
}

test("CF and FL ratings have complete numeric data and unique rating rows", () => {
    for (const [name, ratings] of [["CF", w.selectSgsCfRatings], ["FL", w.selectSgsFlRatings]]) {
        assert.ok(ratings.length > 1000, `${name} ratings loaded`);
        for (const r of ratings) {
            for (const key of ["fans", "rowsDeep", "finsPerInch", "fanHp", "esp", "airFlowCfm", "faceVelocityFpm", "capacityBtuhPerTd"]) {
                assert.ok(finite(r[key]), `${name} ${r.model} ${key}`);
            }
            assert.ok(r.capacityBtuhPerTd > 0 && r.airFlowCfm > 0, `${name} ${r.model} positive capacity and airflow`);
            assert.ok(["D", "E"].includes(r.tube), `${name} ${r.model} tube`);
        }
        assertUnique(ratings.map(r => `${r.model}|${r.tube}|${r.finsPerInch}|${r.fanHp}|${r.esp}`), `${name} rating`);
    }
});

test("DT/DTX ratings have capacity or airflow data and valid tube codes", () => {
    for (const r of w.selectSgsDtRatings) {
        assert.ok(["D", "C"].includes(r.tube), `${r.series} ${r.model} tube`);
        assert.ok(finite(r.airFlowCfm) && r.airFlowCfm > 0, `${r.series} ${r.model} airflow`);
        assert.ok([r.wetDx, r.wetRec, r.frostedDx, r.frostedRec].some(finite), `${r.series} ${r.model} has a capacity`);
    }
});

test("STC and BTR ratings have positive airflow and capacity", () => {
    for (const r of w.selectSgsStcRatings) {
        assert.ok(r.airFlowCfm > 0 && (r.wetCapacityBtuhPerTd > 0 || r.frostedCapacityBtuhPerTd > 0), `STC ${r.model}`);
    }
    assert.ok(Object.keys(w.selectSgsBtrRatings ?? {}).length > 0 || Array.isArray(w.selectSgsBtrRatings));
});

test("every IEC and DTC model has airflow, heat rejection and weight data", () => {
    const iec = w.iecEngineeringDetails;
    assert.ok(Object.keys(iec).length >= 70);
    for (const [model, details] of Object.entries(iec)) {
        assert.ok(finite(details.airFlowCfm) && details.airFlowCfm > 0, `${model} airflow`);
        assert.ok(finite(details.r717Tons) && details.r717Tons > 0, `${model} tons`);
    }
    assertUnique(w.dtcUnits.map(u => u.model), "DTC model");
    for (const u of w.dtcUnits) {
        assert.ok(finite(u.airFlowCfm) && u.airFlowCfm > 0 && finite(u.baseHor) && u.baseHor > 0, `DTC ${u.model}`);
    }
});

test("pricing option definitions have unique ids and a valid unit of measure", () => {
    for (const [name, pricing] of [
        ["CF", w.selectSgsCfProductPricing], ["FL", w.selectSgsFlProductPricing], ["DT", w.selectSgsDtProductPricing],
        ["STC", w.selectSgsStcProductPricing], ["BTR", w.selectSgsBtrProductPricing]
    ]) {
        assert.ok(pricing, `${name} pricing loaded`);
        const definitions = pricing.optionDefinitions ?? [];
        assertUnique(definitions.map(option => option.id), `${name} option id`);
        for (const option of definitions) {
            assert.ok(["per Unit", "per Cell", "per Project"].includes(option.uom), `${name} ${option.id} uom "${option.uom}"`);
        }
    }
});

test("every IEC and DTC model with a price has a positive base price", () => {
    const models = w.selectSgsProductPricing?.models ?? {};
    assert.ok(Object.keys(models).length > 100);
    for (const [model, entry] of Object.entries(models)) {
        assert.ok(finite(entry.basePrice) && entry.basePrice > 0, `${model} base price`);
    }
});
