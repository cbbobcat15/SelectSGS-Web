// Page layout for the quote's pricing table. Pure functions (no DOM) so the pagination can be tested on its own.
//
// The pricing table keeps growing as lines are added. When it prints on several pages every page repeats the column headings and
// footer (set by the worksheet), ends with a "carried forward" subtotal, and the next page begins with the matching "brought
// forward" row, so the running total always reads down the pages. The grand total sits on the last page.
(function () {
    "use strict";

    // A block is a list of rows that belong together, e.g. a line item, its description and its options.
    // Rows: { type, height (points), amount (price this row adds to the running total, default 0), keepWithNext }
    // Rows linked by keepWithNext are never split across a page break.
    //
    // options:
    //   firstBudget    points available for rows on page 1 (below the letterhead)
    //   nextBudget     points available on every later page (below the repeated column headings)
    //   carryHeight    height of a brought-forward / carried-forward row
    //   closingHeight  height of the closing block (lead time, grand total, terms) that follows the last row
    function paginate(blocks, { firstBudget, nextBudget, carryHeight, closingHeight }) {
        const pages = [];
        let runningTotal = 0;
        let page = null;

        function startPage() {
            const number = pages.length + 1;
            page = { number, rows: [], used: 0, budget: number === 1 ? firstBudget : nextBudget, hasBody: false };
            if (number > 1) {
                page.rows.push({ type: "carryIn", height: carryHeight, amount: 0, total: runningTotal, from: number - 1 });
                page.used += carryHeight;
            }
            pages.push(page);
        }

        function endPage() {
            page.rows.push({ type: "carryOut", height: carryHeight, amount: 0, total: runningTotal, to: page.number + 1 });
            page.used += carryHeight;
        }

        const chains = [];
        for (const block of blocks) {
            let chain = [];
            for (const row of block.rows) {
                chain.push(row);
                if (!row.keepWithNext) {
                    chains.push(chain);
                    chain = [];
                }
            }
            if (chain.length) chains.push(chain);
        }

        startPage();
        for (const chain of chains) {
            const height = chain.reduce((sum, row) => sum + row.height, 0);
            // Every page except the last reserves room for its carried-forward row.
            const room = page.budget - page.used - carryHeight;
            if (height > room && page.hasBody) {
                endPage();
                startPage();
            }
            for (const row of chain) {
                runningTotal += row.amount || 0;
                page.rows.push({ ...row });
                page.used += row.height;
            }
            page.hasBody = true;
        }

        // The closing block needs its own room on the last page; if it does not fit, it moves to a fresh page.
        if (closingHeight > page.budget - page.used) {
            endPage();
            startPage();
        }
        return { pages, grandTotal: runningTotal };
    }

    window.selectSgsQuoteLayout = { paginate };
})();
