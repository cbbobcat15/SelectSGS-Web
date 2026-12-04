const test = require("node:test");
const assert = require("node:assert/strict");
const { loadBrowserScripts } = require("./helpers");

const { selectSgsQuoteLayout: layout } = loadBrowserScripts("quote-layout.js");
const options = { firstBudget: 100, nextBudget: 100, carryHeight: 10, closingHeight: 30 };
const line = (amount, extra = {}) => ({ rows: [{ type: "unit", height: 20, amount, ...extra }] });

test("a short quote stays on one page with no carried rows", () => {
    const { pages, grandTotal } = layout.paginate([line(100), line(250)], options);
    assert.equal(pages.length, 1);
    assert.deepEqual(Array.from(pages[0].rows, row => row.type), ["unit", "unit"]);
    assert.equal(grandTotal, 350);
});

test("a long quote carries the running total from page to page", () => {
    const { pages, grandTotal } = layout.paginate(Array.from({ length: 12 }, () => line(100)), options);
    assert.ok(pages.length > 2);
    pages.forEach((page, index) => {
        const first = page.rows[0];
        const last = page.rows[page.rows.length - 1];
        if (index > 0) {
            assert.equal(first.type, "carryIn");
            assert.equal(first.total, pages[index - 1].rows.at(-1).total, "brought forward equals the previous page's carried forward");
        }
        if (index < pages.length - 1) assert.equal(last.type, "carryOut");
        assert.ok(page.used <= page.budget, `page ${page.number} fits its budget`);
    });
    assert.equal(grandTotal, 1200);
    assert.equal(pages.at(-2).rows.at(-1).total + 100 * pages.at(-1).rows.filter(row => row.type === "unit").length, 1200);
});

test("rows linked with keepWithNext are never split across pages", () => {
    const block = amount => ({ rows: [
        { type: "unit", height: 20, amount, keepWithNext: true },
        { type: "option", height: 20, amount: 0, keepWithNext: true },
        { type: "lineTotal", height: 20, amount: 0 }
    ] });
    const { pages } = layout.paginate([block(1), block(2), block(3), block(4)], options);
    for (const page of pages) {
        const types = page.rows.map(row => row.type).filter(type => !type.startsWith("carry"));
        assert.equal(types.length % 3, 0, "whole line items on every page");
    }
});

test("the closing block moves to a fresh page when it does not fit", () => {
    const { pages } = layout.paginate([line(1), line(2), line(3), line(4)], { ...options, closingHeight: 30 });
    const last = pages.at(-1);
    assert.equal(last.rows.filter(row => row.type === "unit").length, 0);
    assert.equal(last.rows[0].type, "carryIn");
    assert.equal(last.rows[0].total, 10);
});
