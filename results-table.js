// Sortable, selectable results table shared by the BTR, STC, CF, FL and DT evaporator selections.
//
// Each product line supplies its columns (rowValues) and how a unit is identified; this file owns the sorting, the aria-sort
// markers, row selection and the click/keyboard handling that used to be copied for every product line.
(function () {
    "use strict";

    // Numbers sort numerically with missing values (and a zero list price) last; the model sorts as text.
    function defaultSortValue(unit, key) {
        if (key === "model") return unit.model;
        const value = unit[key];
        return Number.isFinite(value) && !(key === "listPrice" && !value) ? value : null;
    }

    // Sorts a copy of `units`. Units without a value for the sort key always go last; ties fall back to the unit's id.
    function sortUnits(units, { sortKey, direction, sortValue = defaultSortValue, getId }) {
        const sign = direction === "asc" ? 1 : -1;
        return [...units].sort((first, second) => {
            const firstValue = sortValue(first, sortKey);
            const secondValue = sortValue(second, sortKey);
            if (firstValue === null && secondValue === null) return 0;
            if (firstValue === null) return 1;
            if (secondValue === null) return -1;
            const comparison = typeof firstValue === "string"
                ? firstValue.localeCompare(secondValue, undefined, { numeric: true })
                : firstValue - secondValue;
            return comparison * sign || getId(first).localeCompare(getId(second), undefined, { numeric: true });
        });
    }

    // config:
    //   rowsBody, header   the <tbody> and the header <tr> (its <th data-sort="key"> cells carry the sort buttons)
    //   statusElement      shows the "Click Find Units" message when the results are cleared
    //   idField            "model" or "key": the unit property that identifies a unit in this table
    //   rowValues(unit)    the text of each cell, in column order
    //   sortValue(unit, key) optional override of defaultSortValue
    //   onSelect()         called after a unit is selected
    //   onChange()         called after the rows are rendered, a unit is selected or the table is cleared
    //   details(unit)      optional [label, value] pairs shown in a row under the selected unit
    function create({ rowsBody, header, statusElement, idField, rowValues, sortValue = defaultSortValue, onSelect = () => {}, onChange = () => {}, details = () => [] }) {
        const datasetName = idField === "model" ? "unitModel" : "unitKey";
        const selector = idField === "model" ? "tr[data-unit-model]" : "tr[data-unit-key]";
        const getId = unit => unit[idField];

        // Cell styling: the model reads as a code, and the capacity difference becomes a colored badge (closer to target is greener).
        function styleCell(cell, value, index) {
            const text = String(value);
            if (index === 0) {
                cell.classList.add("model-cell");
            } else if (/^[+-]?\d+(\.\d+)?%$/.test(text)) {
                const badge = document.createElement("span");
                const size = Math.abs(parseFloat(text));
                badge.className = `cap-badge ${size <= 5 ? "cap-good" : size <= 10 ? "cap-ok" : "cap-far"}`;
                badge.textContent = text;
                cell.append(badge);
                return;
            }
            cell.textContent = text;
        }

        // The details of the selected unit, as an extra row directly under it.
        function showDetails() {
            for (const old of rowsBody.querySelectorAll("tr.unit-detail-row")) old.remove();
            const selected = rowsBody.querySelector('tr[aria-selected="true"]');
            const unit = selected && table.units.find(candidate => String(getId(candidate)) === selected.dataset[datasetName]);
            const pairs = unit ? details(unit).filter(([, value]) => value !== undefined && value !== null && value !== "") : [];
            if (!pairs.length) return;
            const row = document.createElement("tr");
            row.className = "unit-detail-row";
            const cell = document.createElement("td");
            cell.colSpan = header.children.length;
            const list = document.createElement("dl");
            for (const [label, value] of pairs) {
                const item = document.createElement("div");
                const term = document.createElement("dt");
                const description = document.createElement("dd");
                term.textContent = label;
                description.textContent = value;
                item.append(term, description);
                list.append(item);
            }
            cell.append(list);
            row.append(cell);
            selected.after(row);
        }

        const table = {
            idField,
            units: [],
            selectedKey: null,
            sortKey: "listPrice",
            sortDirection: "asc",

            render() {
                const sorted = sortUnits(table.units, {
                    sortKey: table.sortKey, direction: table.sortDirection, sortValue, getId
                });
                for (const th of header.querySelectorAll("th")) {
                    th.setAttribute("aria-sort", th.dataset.sort !== table.sortKey
                        ? "none"
                        : table.sortDirection === "asc" ? "ascending" : "descending");
                }
                rowsBody.replaceChildren();
                for (const unit of sorted) {
                    const row = document.createElement("tr");
                    row.dataset[datasetName] = getId(unit);
                    row.tabIndex = 0;
                    row.setAttribute("aria-selected", String(getId(unit) === table.selectedKey));
                    rowValues(unit).forEach((value, index) => {
                        const cell = document.createElement("td");
                        styleCell(cell, value, index);
                        row.append(cell);
                    });
                    rowsBody.append(row);
                }
                showDetails();
                onChange();
            },

            select(id) {
                if (!table.units.some(unit => getId(unit) === id)) return;
                table.selectedKey = id;
                for (const row of rowsBody.querySelectorAll(selector)) row.setAttribute("aria-selected", String(row.dataset[datasetName] === id));
                showDetails();
                onSelect();
                onChange();
            },

            clear(message) {
                table.units = [];
                table.selectedKey = null;
                rowsBody.replaceChildren();
                if (message !== undefined) statusElement.textContent = message;
                onChange();
            }
        };

        header.addEventListener("click", event => {
            const button = event.target.closest("[data-sort-button]");
            if (!button) return;
            const key = button.dataset.sortButton;
            if (key === table.sortKey) {
                table.sortDirection = table.sortDirection === "asc" ? "desc" : "asc";
            } else {
                table.sortKey = key;
                table.sortDirection = "asc";
            }
            table.render();
        });
        rowsBody.addEventListener("click", event => {
            const row = event.target.closest(selector);
            if (row) table.select(row.dataset[datasetName]);
        });
        rowsBody.addEventListener("keydown", event => {
            if ((event.key === "Enter" || event.key === " ") && event.target.matches(selector)) {
                event.preventDefault();
                table.select(event.target.dataset[datasetName]);
            }
        });
        return table;
    }

    window.selectSgsResultsTable = { create, sortUnits, defaultSortValue };
})();
