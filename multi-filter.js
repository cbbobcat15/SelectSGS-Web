// Turns each results filter dropdown (FPI, Rows Deep, Tube Diameter, Series, Fan Speed) into a multi-choice control: tick as
// many values as wanted ("3 and 4 FPI, but not 6"), or tick All. The original <select> stays in the page, hidden, and its
// `value` becomes a comma-separated list ("" means All, "3,4" means 3 or 4), so saved units and existing code keep working.
(function () {
    function list(value) {
        const values = String(value ?? "").split(",").map(item => item.trim()).filter(Boolean);
        return values.length ? values : null;
    }

    function enhance(select) {
        const options = [...select.options].filter(option => option.value !== "");
        const labels = new Map(options.map(option => [option.value, option.textContent.trim()]));
        let selected = new Set();

        const wrap = document.createElement("div");
        wrap.className = "multi-filter";
        const button = document.createElement("button");
        button.type = "button";
        button.id = `${select.id}-button`;
        button.className = "multi-filter-button";
        button.setAttribute("aria-haspopup", "true");
        button.setAttribute("aria-expanded", "false");
        const panel = document.createElement("div");
        panel.className = "multi-filter-panel";
        panel.hidden = true;
        panel.setAttribute("role", "group");

        function makeChoice(value, text) {
            const row = document.createElement("label");
            const box = document.createElement("input");
            box.type = "checkbox";
            box.value = value;
            row.append(box, document.createTextNode(text));
            panel.append(row);
            return box;
        }
        const allBox = makeChoice("", "All");
        const boxes = options.map(option => makeChoice(option.value, labels.get(option.value)));

        function currentValue() {
            return options.filter(option => selected.has(option.value)).map(option => option.value).join(",");
        }
        function render() {
            allBox.checked = selected.size === 0;
            for (const box of boxes) box.checked = selected.has(box.value);
            button.textContent = selected.size === 0
                ? "All"
                : options.filter(option => selected.has(option.value)).map(option => labels.get(option.value)).join(", ");
        }
        function announce() {
            for (const type of ["input", "change"]) select.dispatchEvent(new Event(type, { bubbles: true }));
        }
        function setOpen(open) {
            panel.hidden = !open;
            button.setAttribute("aria-expanded", String(open));
        }

        Object.defineProperty(select, "value", {
            configurable: true,
            get: currentValue,
            set(next) {
                selected = new Set((list(next) ?? []).filter(value => labels.has(value)));
                render();
            }
        });

        panel.addEventListener("change", event => {
            const box = event.target;
            if (box === allBox) selected = new Set();
            else if (box.checked) selected.add(box.value);
            else selected.delete(box.value);
            render();
            announce();
        });
        button.addEventListener("click", () => setOpen(panel.hidden));
        document.addEventListener("click", event => { if (!wrap.contains(event.target)) setOpen(false); });
        wrap.addEventListener("keydown", event => {
            if (event.key === "Escape") { setOpen(false); button.focus(); }
        });
        wrap.addEventListener("focusout", event => {
            if (!wrap.contains(event.relatedTarget)) setOpen(false);
        });

        select.hidden = true;
        select.after(wrap);
        wrap.append(button, panel);
        document.querySelector(`label[for="${select.id}"]`)?.setAttribute("for", button.id);
        render();
    }

    window.selectSgsMultiFilter = { list, enhance };
    for (const select of document.querySelectorAll(".btr-result-filter select")) enhance(select);
})();
