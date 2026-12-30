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
    for (const h of tc.hardwareOptions || []) {
        if (typeof h.imageUrl === "string" && h.imageUrl.startsWith("/static/"))
            h.imageUrl = cfg.route + "/docs" + h.imageUrl;
    }
    delete tc.multiplayer; delete tc.teachertool; delete tc.kiosk; delete tc.skillMap; delete tc.electronManifest;
    wj(path.join(up, "targetconfig.json"), tc);

    // Fix root-relative hardware card imageUrl in hw---* libs for subpath hosting
    for (const d of fs.readdirSync(path.join(up, "libs")).filter(n => n.startsWith("hw---"))) {
        const pf = path.join(up, "libs", d, "pxt.json");
        if (!fs.existsSync(pf)) continue;
        const pj = rj(pf);
        if (pj.card && typeof pj.card.imageUrl === "string" && pj.card.imageUrl.startsWith("/static/")) {
            pj.card.imageUrl = cfg.route + "/docs" + pj.card.imageUrl;
            wj(pf, pj);
        }
    }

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
    // only English (built in), Dutch and Catalan are offered
    for (const l of fs.readdirSync(path.join(site, "locales"))) if (l !== "ca" && l !== "nl") fs.rmSync(path.join(site, "locales", l), { recursive: true });
    // pxt staticpkg did not emit locales/nl from --locs-src; copy the validated Dutch files if needed
    {
        const nlOut = path.join(site, "locales", "nl");
        const nlSrc = path.join(root, "locales", "nl");
        if (!fs.existsSync(path.join(nlOut, "strings.json")) && fs.existsSync(path.join(nlSrc, "strings.json"))) {
            fs.mkdirSync(nlOut, { recursive: true });
            const trimMap = (obj) => {
                const out = {};
                for (const k of Object.keys(obj).sort()) {
                    const v = String(obj[k]).trim();
                    if (v) out[k] = v;
                }
                return out;
            };
            const pairs = [
                ["strings.json", "strings.json"],
                ["target-strings.json", path.join("arcade", "target-strings.json")],
                ["sim-strings.json", path.join("arcade", "sim-strings.json")],
                ["bundled-strings.json", path.join("arcade", "base-strings.json")],
            ];
            for (const [dest, src] of pairs) {
                const data = trimMap(JSON.parse(fs.readFileSync(path.join(nlSrc, src), "utf8")));
                fs.writeFileSync(path.join(nlOut, dest), JSON.stringify(data, null, 2) + "\n");
            }
        }
    }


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
    // unique release id per build so caches and targetconfig invalidate automatically
    h = h.replaceAll('"pxtRelId": "localDirRelId"', '"pxtRelId": "' + cfg.version + '"');
    sub(app, '<script type="text/javascript" src="' + cfg.route + '/ezy-release.js?v=' + cfg.version + '"><\/script>\n    ' + app);
    sub('<script>ezyLang.install(pxt);<\/script>', '<script>ezyLang.install(pxt); ezyRelease.install(pxt);<\/script>');
    // cache-busting for everything that changes with a release
    for (const f of ["pxtweb.js", "pxtapp.js", "target.js", "main.js", "semantic.css"]) h = h.replaceAll(cfg.route + "/" + f + '"', cfg.route + "/" + f + "?v=" + cfg.version + '"');
    sub('href="' + cfg.route + '/semantic.css?v=' + cfg.version + '" type="text/css">', 'href="' + cfg.route + '/semantic.css?v=' + cfg.version + '" type="text/css">\n    <link rel="stylesheet" href="' + cfg.route + '/ezy-brand.css?v=' + cfg.version + '" type="text/css">');
    sub('href="' + cfg.route + '/ezy-brand.css?v=' + cfg.version + '" type="text/css">', 'href="' + cfg.route + '/ezy-brand.css?v=' + cfg.version + '" type="text/css">\n    <link rel="stylesheet" href="' + cfg.route + '/ezy-home.css?v=' + cfg.version + '" type="text/css">\n    <script defer src="' + cfg.route + '/ezy-home.js?v=' + cfg.version + '"><\/script>\n    <link rel="stylesheet" href="' + cfg.route + '/ezy-tutorial-import.css?v=' + cfg.version + '" type="text/css">\n    <script defer src="' + cfg.route + '/ezy-tutorial-import.js?v=' + cfg.version + '"><\/script>');

    // fix unreplaced @cdnUrl@ meta image placeholders and strip Microsoft App Insights telemetry
    h = h.replaceAll("@cdnUrl@/blob/71b776fd67eab3eb8c4d6015e000aae7a2891397/static/ezy/icon-192.png", "https://ezycode.tech" + cfg.route + "/docs/static/ezy/icon-192.png");
    h = h.replaceAll("@cdnUrl@/blob/ef0ee9920ad5edeacce99d8701a33b602918dfe1/static/ezy/card.png", "https://ezycode.tech" + cfg.route + "/docs/static/ezy/card.png");
    h = h.replace('class="ui large main loader msft"', 'class="ui large main loader"');
    h = h.replace(/<!-- include apptracking\.html -->[\s\S]*?<!-- end include apptracking\.html -->/, "<!-- Telemetry disabled for EzyBlocks Arcade -->\n<script>window.loadAppInsights = function () { return false; };<\/script>");
    fs.writeFileSync(idx, h);

    // images in the stylesheets: correct the path, drop the Microsoft logos on the loading screens
    for (const f of fs.readdirSync(site).filter(f => f.endsWith(".css"))) {
        const p = path.join(site, f), css = fs.readFileSync(p, "utf8");
        const out = css.replace(/url\(["']?\.\.\/docs\/static\/(Mic|org)[^)]*\)/g, "none").replaceAll("../docs/static/", "docs/static/");
        if (out !== css) fs.writeFileSync(p, out);
    }

    // strip Microsoft branding & telemetry from local reference/docs HTML pages
    const docsLogo = '<a class="logo-group" role="menuitem" href="' + cfg.route + '/" style="text-decoration:none;color:inherit;"><img class="desktop-only" src="' + cfg.route + '/docs/static/ezy/wordmark.svg" alt="EzyCode" style="height:24px;width:auto;"><img class="desktop-hidden" src="' + cfg.route + '/docs/static/ezy/logo.svg" alt="EzyCode" style="height:24px;width:auto;"><div class="header-title desktop-only"><span>EzyBlocks Arcade</span></div></a>';
    const docsFooter = '<!-- include footer.html -->\n<footer class="ui vertical footer segment hideprint docs inverted" aria-hidden="false"><div class="ui center aligned container"><div class="ui container horizontal small divided link list"><a class="item" href="https://ezycode.tech/" target="_blank" rel="noopener">EzyCode</a><a class="item" href="' + cfg.route + '/">EzyBlocks Arcade</a></div><div class="ui container horizontal small link list" style="margin-top:0.5rem;"><span class="item">' + cfg.appTheme.copyrightText + '</span></div></div></footer>\n<!-- end include footer.html -->';
    const walkDocs = dir => {
        for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, ent.name);
            if (ent.isDirectory()) walkDocs(p);
            else if (ent.name.endsWith(".html")) {
                let dh = fs.readFileSync(p, "utf8");
                const orig = dh;
                dh = dh.replaceAll('content="@msmakecode"', 'content=""')
                    .replaceAll('property="og:site_name" content="Microsoft MakeCode"', 'property="og:site_name" content="EzyBlocks Arcade"')
                    .replaceAll('content="docs/static/ezy/card.png"', 'content="https://ezycode.tech' + cfg.route + '/docs/static/ezy/card.png"')
                    .replaceAll('href="docs/static/ezy/icon-192.png"', 'href="' + cfg.route + '/docs/static/ezy/icon-192.png"')
                    .replace(/<div class="logo-group" role="menuitem">[\s\S]*?<\/div>\s*<\/div>/, docsLogo)
                    .replace(/<form id="tocsearch1"[\s\S]*?<\/form>/, "")
                    .replace(/<!-- include footer\.html -->[\s\S]*?<!-- end include footer\.html -->/, docsFooter)
                    .replace(/<!-- include tracking\.html -->[\s\S]*?<!-- end include tracking\.html -->/, "");
                if (dh !== orig) fs.writeFileSync(p, dh);
            }
        }
    };
    if (fs.existsSync(path.join(site, "docs"))) walkDocs(path.join(site, "docs"));
    // patch embed.js release id
    const embedPath = path.join(site, "embed.js");
    if (fs.existsSync(embedPath)) {
        fs.writeFileSync(embedPath, fs.readFileSync(embedPath, "utf8").replaceAll('"pxtRelId": "localDirRelId"', '"pxtRelId": "' + cfg.version + '"'));
    }

    // clean simulatorserviceworker.js placeholders
    const simSwPath = path.join(site, "simulatorserviceworker.js");
    if (fs.existsSync(simSwPath)) {
        const ssw = fs.readFileSync(simSwPath, "utf8")
            .replaceAll("@relprefix@", cfg.route + "/")
            .replaceAll("@pxtRelId@", cfg.version)
            .replaceAll("@simUrl@", cfg.route + "/simulator.html");
        fs.writeFileSync(simSwPath, ssw);
    }

    // generate release-versioned serviceworker.js (network-first for HTML/JSON, cache-first for versioned assets, offline fallback)
    const routeSlash = cfg.route + "/";
    const versionedAssets = ["ezy-lang.js", "ezy-release.js", "pxtweb.js", "pxtapp.js", "target.js", "main.js", "semantic.css", "ezy-brand.css", "ezy-home.css", "ezy-home.js", "ezy-tutorial-import.css", "ezy-tutorial-import.js", "targetconfig.json"];
    const staticAssets = [
        "simulator.html", "sim.css", "pxtsim.js", "sim.js", "semantic.js", "jquery.js",
        "pxtlib.js", "pxtcompiler.js", "pxtpy.js", "pxtworker.js", "pxtembed.js",
        "blockly.css", "rtlsemantic.css", "worker.js", "monacoworker.js", "tsworker.js",
        "ezycode-favicon.svg", "docs/static/ezy/logo.svg", "docs/static/ezy/wordmark.svg",
        "docs/static/ezy/card.png", "docs/static/ezy/icon-192.png",
        "locales/ca/strings.json", "locales/ca/target-strings.json", "locales/ca/sim-strings.json", "locales/ca/bundled-strings.json",
        "locales/nl/strings.json", "locales/nl/target-strings.json", "locales/nl/sim-strings.json", "locales/nl/bundled-strings.json"
    ];
    const precache = [routeSlash];
    for (const f of versionedAssets) {
        if (fs.existsSync(path.join(site, f))) precache.push(routeSlash + f + "?v=" + cfg.version);
    }
    for (const f of staticAssets) {
        if (fs.existsSync(path.join(site, f))) {
            precache.push(routeSlash + f + (f.startsWith("locales/") ? "?v=" + cfg.version : ""));
        }
    }
    const swCode = [
        "// EzyBlocks Arcade service worker (generated by scripts/build.mjs)",
        "const RELEASE_ID = " + JSON.stringify(cfg.version) + ";",
        "const CACHE_NAME = \"ezyblocks-arcade;\" + RELEASE_ID;",
        "const ROUTE = " + JSON.stringify(routeSlash) + ";",
        "const PRECACHE_URLS = " + JSON.stringify(precache, null, 2) + ";",
        "self.addEventListener(\"install\", event => {",
        "    event.waitUntil(",
        "        caches.open(CACHE_NAME).then(cache =>",
        "            Promise.allSettled(PRECACHE_URLS.map(u => cache.add(u)))",
        "        ).then(() => self.skipWaiting())",
        "    );",
        "});",
        "self.addEventListener(\"activate\", event => {",
        "    event.waitUntil(",
        "        caches.keys().then(keys => Promise.all(",
        "            keys.filter(k => (k.startsWith(\"ezyblocks-arcade;\") || k.startsWith(\"makecode;\")) && k !== CACHE_NAME)",
        "                .map(k => caches.delete(k))",
        "        )).then(() => self.clients.claim())",
        "    );",
        "});",
        "function isNetworkFirst(request, url) {",
        "    if (request.mode === \"navigate\") return true;",
        "    const p = url.pathname;",
        "    return p === ROUTE || p === ROUTE + \"index.html\" || p === ROUTE + \"simulator.html\" ||",
        "        p === ROUTE + \"targetconfig.json\" || p === ROUTE + \"target.json\" ||",
        "        p.startsWith(ROUTE + \"docs/ezy/\");",
        "}",
        "self.addEventListener(\"fetch\", event => {",
        "    const req = event.request;",
        "    if (req.method !== \"GET\") return;",
        "    const url = new URL(req.url);",
        "    if (url.origin !== self.location.origin || !url.pathname.startsWith(ROUTE)) return;",
        "    if (url.pathname === ROUTE + \"serviceworker.js\" || url.pathname === ROUTE + \"simulatorserviceworker.js\") return;",
        "    if (isNetworkFirst(req, url)) {",
        "        event.respondWith(",
        "            fetch(req, url.pathname.startsWith(ROUTE + \"docs/ezy/\") ? { cache: \"no-cache\" } : {}).then(resp => {",
        "                if (resp && resp.ok) {",
        "                    const copy = resp.clone();",
        "                    caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});",
        "                }",
        "                return resp;",
        "            }).catch(() => caches.match(req).then(hit => hit || (req.mode === \"navigate\" ? caches.match(ROUTE) : undefined)))",
        "        );",
        "        return;",
        "    }",
        "    event.respondWith(",
        "        caches.match(req).then(hit => hit || fetch(req).then(resp => {",
        "            if (resp && resp.ok) {",
        "                const copy = resp.clone();",
        "                caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});",
        "            }",
        "            return resp;",
        "        }))",
        "    );",
        "});",
        ""
    ].join("\n");
    fs.writeFileSync(path.join(site, "serviceworker.js"), swCode);

    console.log("site ready:", site);
}

if (!process.argv.includes("--post")) {
    prepare();
    run("node", ["scripts/validate-ca.mjs", ...process.argv.slice(2)]);
    run("node", ["scripts/validate-nl.mjs", ...process.argv.slice(2)]);
    run("node", ["node_modules/pxt-core/built/pxt.js", "staticpkg", "--route", cfg.route, "--no-appcache", "--locs-src", path.join(root, "locales")], up);
}
post();
