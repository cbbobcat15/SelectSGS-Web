const test = require("node:test");
const assert = require("node:assert/strict");
const { loadBrowserScripts } = require("./helpers");

const { sortUnits, defaultSortValue } = loadBrowserScripts("results-table.js").selectSgsResultsTable;
const units = [
    { model: "B-10", key: "B", listPrice: 300, actualTr: 5 },
    { model: "A-2", key: "A", listPrice: 100, actualTr: 7 },
    { model: "C-1", key: "C", listPrice: 0, actualTr: NaN },
    { model: "A-10", key: "D", listPrice: 200, actualTr: 7 }
];
const sort = (sortKey, direction) =>
    sortUnits(units, { sortKey, direction, getId: unit => unit.key }).map(unit => unit.key).join("");

test("numbers sort ascending and descending", () => {
    assert.equal(sort("listPrice", "asc"), "ADBC");
    assert.equal(sort("listPrice", "desc"), "BDAC");
});

test("units without a value (including a zero list price) always sort last", () => {
    assert.equal(sort("listPrice", "asc").slice(-1), "C");
    assert.equal(sort("listPrice", "desc").slice(-1), "C");
    assert.equal(sort("actualTr", "asc").slice(-1), "C");
    assert.equal(sort("actualTr", "desc").slice(-1), "C");
});

test("ties fall back to the unit id", () => {
    assert.equal(sort("actualTr", "asc"), "BADC");
});

test("models sort as text with numbers in natural order", () => {
    assert.equal(sort("model", "asc"), "ADBC");
    assert.equal(sort("model", "desc"), "CBDA");
});

test("does not change the input array", () => {
    const before = units.map(unit => unit.key).join("");
    sort("listPrice", "desc");
    assert.equal(units.map(unit => unit.key).join(""), before);
});

test("default sort value ignores non-numeric values", () => {
    assert.equal(defaultSortValue({ listPrice: 0 }, "listPrice"), null);
    assert.equal(defaultSortValue({ actualTr: "N/A" }, "actualTr"), null);
    assert.equal(defaultSortValue({ actualTr: 3 }, "actualTr"), 3);
});
