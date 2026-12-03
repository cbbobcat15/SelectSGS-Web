const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { root } = require("./helpers");

const pages = ["index.html", "unit-selection.html", "login.html"];
const read = name => fs.readFileSync(path.join(root, name), "utf8");

test("every page sets a Content-Security-Policy that blocks inline script and other origins", () => {
    for (const page of pages) {
        const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(read(page))?.[1];
        assert.ok(policy, `${page} has a CSP meta tag`);
        assert.match(policy, /default-src 'self'/);
        assert.match(policy, /script-src 'self'(?:;|$)/, `${page} script-src must not allow inline scripts`);
        assert.match(policy, /object-src 'none'/);
        assert.doesNotMatch(policy, /unsafe-eval|https?:\/\/|\*/, `${page} policy must not open other origins`);
    }
});

test("pages have no inline scripts or inline event handlers (the policy would block them)", () => {
    for (const page of pages) {
        const html = read(page);
        for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
            assert.match(match[1], /\bsrc="/, `${page} has an inline <script>`);
            assert.equal(match[2].trim(), "", `${page} has script content next to a src`);
        }
        assert.doesNotMatch(html, /\son[a-z]+="/i, `${page} has an inline event handler`);
        assert.doesNotMatch(html, /javascript:/i, `${page} has a javascript: URL`);
    }
});

test("pages load only local scripts, and every referenced script exists", () => {
    for (const page of pages) {
        for (const match of read(page).matchAll(/<script\b[^>]*\bsrc="([^"]*)"/g)) {
            const source = match[1];
            assert.doesNotMatch(source, /^(?:[a-z]+:)?\/\//i, `${page} loads a remote script: ${source}`);
            assert.ok(fs.existsSync(path.join(root, source.split("?")[0])), `${page} references missing ${source}`);
        }
    }
});

test("the host-level _headers file carries the same protections", () => {
    const headers = read("_headers");
    for (const name of ["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options"]) {
        assert.match(headers, new RegExp(name));
    }
    assert.match(headers, /frame-ancestors 'none'/);
});

test("no page or script uses eval, new Function or document.write", () => {
    const files = fs.readdirSync(root).filter(name => /\.(js|html)$/.test(name) && !/-(ratings|pricing|data|units)\.js$/.test(name));
    for (const file of files) {
        assert.doesNotMatch(read(file), /\beval\(|new Function\(|document\.write\(/, `${file} uses a dynamic-code API`);
    }
});
