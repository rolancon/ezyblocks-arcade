#!/usr/bin/env node
// Builds EzyBlocks Arcade: a static, subpath-hosted build of Microsoft MakeCode Arcade.
//   node scripts/build.mjs            full build -> site/
//   node scripts/build.mjs --post     only redo the post-processing step
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const up = path.join(root, ".upstream");
const cfg = JSON.parse(fs.readFileSync(path.join(root, "ezyblocks.config.json"), "utf8"));
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, stdio: "inherit" });
const rj = f => JSON.parse(fs.readFileSync(f, "utf8"));
const wj = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 4) + "\n");
const cp = (a, b) => fs.cpSync(a, b, { recursive: true });

function prepare() {
    if (!fs.existsSync(up)) {
        run("git", ["clone", "--depth", "1", "-b", cfg.upstream.tag, cfg.upstream.repo, up]);
        run("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts"], up);
    }
    // The simulator source is not in the public repo; Microsoft ships the compiled sim.js in the MIT npm package.
    const pkg = path.join(root, ".npm-pxt-arcade");
    if (!fs.existsSync(pkg)) {
        fs.mkdirSync(pkg);
        run("npm", ["pack", cfg.upstream.npm, "--pack-destination", pkg]);
        run("tar", ["xzf", fs.readdirSync(pkg).find(f => f.endsWith(".tgz"))], pkg);
    }
    run("git", ["checkout", "--", "pxtarget.json", "targetconfig.json", "docs", "theme", "libs", "webmanifest.json"], up);

    // ---- target configuration ----
    const t = rj(path.join(up, "pxtarget.json"));
    Object.assign(t, cfg.target);
    const th = t.appTheme;
    Object.assign(th, cfg.appTheme);
    for (const k of cfg.removeAppTheme) delete th[k];
    t.defaultBadges = [];
    t.cacheusedblocksdirs = []; // no tutorials in this build
    t.cloud.cloudProviders = {};
    t.cloud.apiRoot = "https://www.makecode.com/api/";
    delete t.uploadDocs;
    wj(path.join(up, "pxtarget.json"), t);

    const tc = rj(path.join(up, "targetconfig.json"));
    tc.galleries = {};
    delete tc.multiplayer; delete tc.teachertool; delete tc.kiosk; delete tc.skillMap; delete tc.electronManifest;
    wj(path.join(up, "targetconfig.json"), tc);

    // ---- EzyCode header colours ----
    const themeFile = path.join(up, "theme/color-themes/arcade-light.json");
    const ct = rj(themeFile);
    Object.assign(ct.colors, cfg.colors);
    wj(themeFile, ct);

    // ---- keep only editor help pages; tutorials and galleries stay on arcade.makecode.com ----
    const docs = path.join(up, "docs");
    for (const f of fs.readdirSync(docs))
        if (!cfg.keepDocs.includes(f)) fs.rmSync(path.join(docs, f), { recursive: true });
    for (const f of fs.readdirSync(path.join(docs, "static")))
        if (!cfg.keepStatic.includes(f)) fs.rmSync(path.join(docs, "static", f), { recursive: true });
    cp(path.join(root, "overlay/docs"), docs);

    fs.mkdirSync(path.join(up, "public"), { recursive: true }); // staticpkg expects it; Microsoft's own is not in the public repo

    // ---- simulator ----
    fs.rmSync(path.join(up, "sim/public"), { recursive: true, force: true });
    cp(path.join(root, "overlay/sim"), path.join(up, "sim/public"));
    fs.mkdirSync(path.join(up, "built"), { recursive: true });
    cp(path.join(pkg, "package/built/sim.js"), path.join(up, "built/sim.js"));
}

function post() {
    const src = path.join(up, "built/packaged", cfg.route);
    const site = path.join(root, "site");
    fs.rmSync(site, { recursive: true, force: true });
    cp(src, site);
    for (const f of cfg.removeFromSite) fs.rmSync(path.join(site, f), { recursive: true, force: true });
    cp(path.join(root, "overlay/site"), site);
    // only English (built in) and Catalan are offered
    for (const l of fs.readdirSync(path.join(site, "locales"))) if (l !== "ca") fs.rmSync(path.join(site, "locales", l), { recursive: true });

    const idx = path.join(site, "index.html");
    let h = fs.readFileSync(idx, "utf8");
    const sub = (a, b) => { if (!h.includes(a)) throw new Error("index.html: not found: " + a); h = h.replace(a, () => b); };
    const app = '<script type="text/javascript" src="' + cfg.route + '/pxtapp.js"><\/script>';
    sub('<html lang="en"', '<html lang="en" translate="no"');
    sub("<head>", '<head>\n    <script src="' + cfg.route + '/ezy-lang.js?v=' + cfg.version + '"><\/script>');
    sub(app, app + '\n    <script>ezyLang.install(pxt);<\/script>');
    h = h.replace(/<link rel="(shortcut )?icon"[^>]*>\s*/g, "");
    sub("</head>", '    <link rel="icon" type="image/svg+xml" href="' + cfg.route + '/ezycode-favicon.svg">\n</head>');
    // drop the Crowdin in-context translation loader and any Microsoft telemetry include
    h = h.replace(/<script type="text\/javascript">\s*if\(\/\[&\?\]translate=1[\s\S]*?<\/script>/, "");
    // cache-busting for everything that changes with a release
    for (const f of ["pxtapp.js", "target.js", "main.js", "semantic.css"]) h = h.replaceAll(cfg.route + "/" + f + '"', cfg.route + "/" + f + "?v=" + cfg.version + '"');
    sub('href="' + cfg.route + '/semantic.css?v=' + cfg.version + '" type="text/css">', 'href="' + cfg.route + '/semantic.css?v=' + cfg.version + '" type="text/css">\n    <link rel="stylesheet" href="' + cfg.route + '/ezy-brand.css?v=' + cfg.version + '" type="text/css">');
    sub('href="' + cfg.route + '/ezy-brand.css?v=' + cfg.version + '" type="text/css">', 'href="' + cfg.route + '/ezy-brand.css?v=' + cfg.version + '" type="text/css">\n    <link rel="stylesheet" href="' + cfg.route + '/ezy-home.css?v=' + cfg.version + '" type="text/css">\n    <script defer src="' + cfg.route + '/ezy-home.js?v=' + cfg.version + '"><\/script>');
    fs.writeFileSync(idx, h);

    // images in the stylesheets: correct the path, drop the Microsoft logos on the loading screens
    for (const f of fs.readdirSync(site).filter(f => f.endsWith(".css"))) {
        const p = path.join(site, f), css = fs.readFileSync(p, "utf8");
        const out = css.replace(/url\(["']?\.\.\/docs\/static\/(Mic|org)[^)]*\)/g, "none").replaceAll("../docs/static/", "docs/static/");
        if (out !== css) fs.writeFileSync(p, out);
    }
    console.log("site ready:", site);
}

if (!process.argv.includes("--post")) {
    prepare();
    run("node", ["scripts/validate-ca.mjs", ...process.argv.slice(2)]);
    run("node", ["node_modules/pxt-core/built/pxt.js", "staticpkg", "--route", cfg.route, "--no-appcache", "--locs-src", path.join(root, "locales")], up);
}
post();
