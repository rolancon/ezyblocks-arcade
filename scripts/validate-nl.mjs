#!/usr/bin/env node
// Checks translations/nl against translations/en and writes the files the build bundles (locales/nl).
// Fails on invalid JSON, missing or unknown keys, and any placeholder that differs from English.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const rj = f => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));

// Placeholders: {0} {0:s} {id:..}, and in block strings %name(=shadow) $name(=shadow) with | separators.
const braces = s => (s.match(/\{[^{}\s]*\}/g) || []).filter(x => !/^\{\d+:[^}]+\}$/.test(x)).sort();
const blockRefs = s => (s.match(/(?<!\\)[%$][A-Za-z0-9_]+(?:=[A-Za-z0-9_.]+)?/g) || []).sort();
const forms = s => { // block definition alternatives "a||b" are expandable arguments: count must not change
    return (s.match(/\|\|/g) || []).length;
};
const count = (s, c) => s.split(c).length - 1;
const errors = [], stats = [];
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

for (const name of ["ui", "target", "sim", "libs"]) {
    const en = rj("translations/en/" + name + ".json"), ca = rj("translations/nl/" + name + ".json");
    let done = 0;
    for (const k of Object.keys(en)) {
        const e = en[k], c = ca[k];
        if (typeof c !== "string" || !c.trim() && e.trim()) { errors.push(name + ": missing: " + k); continue; }
        done++;
        if (!same(braces(e), braces(c))) errors.push(name + ": {} placeholders differ: " + k + "\n   en: " + e + "\n   nl: " + c);
        const isBlock = name === "libs" ? /\|block$/.test(k) : /%\d|%[a-z]+/i.test(e);
        if (isBlock) {
            if (!same(blockRefs(e), blockRefs(c))) errors.push(name + ": block arguments differ: " + k + "\n   en: " + e + "\n   nl: " + c);
            if (name === "libs" && forms(e) !== forms(c)) errors.push(name + ": || sections differ: " + k);
            // MakeCode falls back to English unless every %name keeps its position ($name may move)
            const fixed = s => s.split("||").map(p => (p.match(/(?<!\\)[%$][A-Za-z0-9_]+/g) || []).map((x, i) => x[0] === "%" ? i + x : "").join()).join("||");
            if (name === "libs" && fixed(e) !== fixed(c)) errors.push(name + ": %arguments moved: " + k + "\n   en: " + e + "\n   nl: " + c);
            for (const ch of ["[", "]"]) if (count(e, ch) !== count(c, ch)) errors.push(name + ": bracket differs: " + k);
            const cond = s => s.includes("||") ? (s.split("||")[1].match(/[%$][A-Za-z0-9_]+/g) || []).sort() : [];
            if (name === "libs" && !same(cond(e), cond(c))) errors.push(name + ": optional arguments moved: " + k);
        }
    }
    for (const k of Object.keys(ca)) if (!(k in en)) errors.push(name + ": unknown key: " + k);
    stats.push(name + " " + done + "/" + Object.keys(en).length);
}
console.log("Dutch coverage: " + stats.join(", "));
if (errors.length) { console.error(errors.join("\n") + "\n" + errors.length + " problem(s)"); if (!process.argv.includes("--draft")) process.exit(1); }
else console.log("All placeholders match the English source.");

const out = path.join(root, "locales/nl");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "arcade"), { recursive: true });
const w = (f, o) => fs.writeFileSync(path.join(out, f), JSON.stringify(o, null, 1) + "\n");
w("strings.json", rj("translations/nl/ui.json"));
w("arcade/target-strings.json", rj("translations/nl/target.json"));
w("arcade/sim-strings.json", rj("translations/nl/sim.json"));
w("arcade/base-strings.json", rj("translations/nl/libs.json")); // the build merges all library files into bundled-strings.json
