// Loads the browser data/calculation scripts (which attach themselves to `window`) into an isolated context for testing.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");

function loadBrowserScripts(...files) {
    const window = {};
    const context = vm.createContext({ window, console, Math, Number, String, Object, Array, JSON });
    for (const file of files) {
        vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
    }
    return window;
}

module.exports = { loadBrowserScripts, root };
