// Browser check for a local or live build:  node verify/verify.cjs <base url> [screenshot dir]
// Needs playwright-core (set NODE_PATH) and Google Chrome.
const { chromium } = require("playwright-core");
const base = (process.argv[2] || "https://ezycode.tech/blocks/arcade/").replace(/\/?$/, "/");
const shots = process.argv[3] || "/tmp";
const KEY = "ezyblocks-arcade-lang";
const OTHER = { "ezyblocks-beginner-lang": "nl", "-snap-setting-language": "de", "ezycode-lang": "fr" };
const fails = [];
const ok = (c, m, extra) => { console.log((c ? "ok   " : "FAIL ") + m + (extra !== undefined ? "  [" + extra + "]" : "")); if (!c) fails.push(m); };

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox", "--use-gl=swiftshader"] });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "nl-NL" });
    const page = await ctx.newPage();
    const errors = [], bad = [], hosts = {};
    let where = "";
    ctx.on("page", p => watch(p)); watch(page);
    function watch(p) {
        p.on("pageerror", e => errors.push(where + ": " + e.message));
        p.on("console", m => { if (m.type() === "error") errors.push(where + " (console): " + m.text().slice(0, 300) + " @ " + (m.location().url || "").slice(0, 140)); });
        p.on("response", r => { const u = new URL(r.url()); hosts[u.host] = (hosts[u.host] || 0) + 1; if (r.status() >= 400) bad.push(where + ": " + r.status() + " " + r.url()); });
        p.on("requestfailed", r => { const t = (r.failure() || {}).errorText; if (t !== "net::ERR_ABORTED") bad.push(where + ": " + t + " " + r.url()); });
    }
    const lang = () => page.evaluate(k => localStorage.getItem(k), KEY);
    const text = () => page.evaluate(() => document.body.innerText);
    const idle = async () => { await page.waitForFunction(() => Array.from(document.querySelectorAll(".newprojectcard, [role=treeitem]")).some(e => e.getBoundingClientRect().width > 0), null, { timeout: 90000 }); await page.waitForTimeout(2500); };

    where = "seed";
    await page.route("**/seed.html", r => r.fulfill({ contentType: "text/html", body: "<p>seed" }));
    await page.goto(base + "seed.html");
    await page.evaluate(o => { for (const k in o) localStorage.setItem(k, o[k]); }, OTHER);

    // 1. English default (browser itself is Dutch)
    where = "en home";
    await page.goto(base); await idle();
    let t = await text();
    ok(await page.title() === "EzyBlocks Arcade", "title", await page.title());
    ok(/New Project/.test(t), "first visit is English");
    console.log("home:", t.replace(/\s+/g, " ").slice(0, 400));
    await page.screenshot({ path: shots + "/arcade-home-en.png" });

    async function openProject(create) {
        await page.click(".newprojectcard");
        await page.waitForTimeout(1200);
        const input = page.locator("input").last();
        await input.fill("Test");
        await page.keyboard.press("Enter");
        await page.waitForSelector(".blocklyFlyout, .blocklyToolbox, .blocklyToolboxDiv", { timeout: 90000 });
        await page.waitForTimeout(6000);
    }
    async function allBlocks(label) {
        const cats = await page.evaluate(() => Array.from(document.querySelectorAll("[role=treeitem]")).map(e => e.innerText.replace(/[^\p{L} ·']/gu, "").trim()).filter(Boolean));
        console.log(label + " categories:", cats.join(" | "));
        const res = {};
        await page.locator("[role=treeitem][id*=advanced]").first().click(); await page.waitForTimeout(800);
        const n = await page.locator("[role=treeitem]").count();
        for (let i = 0; i < n; i++) {
            const el = page.locator("[role=treeitem]").nth(i);
            const name = (await el.innerText()).replace(/[^\p{L} ·']/gu, "").trim();
            const id = await el.getAttribute("id") || "";
            if (!name || /extension|advanced|search|addpackage/i.test(id) || /Extensions|Advanced|Avançat/.test(name)) continue;
            await el.click(); await page.waitForTimeout(700);
            res[name] = await page.evaluate(() => Array.from(document.querySelectorAll(".blocklyFlyout")).filter(f => f.style.display !== "none").map(f => Array.from(f.querySelectorAll(".blocklyDraggable")).filter(b => !b.parentElement.closest(".blocklyDraggable")).map(b => Array.from(b.querySelectorAll("text")).map(x => x.textContent.replace(/\u00a0/g, " ")).join(" "))).flat());
        }
        await page.keyboard.press("Escape");
        return { cats, res };
    }
    where = "en editor";
    await openProject();
    const en = await allBlocks("EN");
    ok(en.cats.includes("Sprites") && en.cats.includes("Controller"), "English toolbox");
    await page.screenshot({ path: shots + "/ezyblocks-arcade-en.png" });

    // 4. a real project: a sprite moved with the controller
    where = "simulator";
    const src = 'let mySprite = sprites.create(img`\n2 2 2 2 2 2 2 2\n2 1 1 1 1 1 1 2\n2 1 5 5 5 5 1 2\n2 1 5 8 8 5 1 2\n2 1 5 8 8 5 1 2\n2 1 5 5 5 5 1 2\n2 1 1 1 1 1 1 2\n2 2 2 2 2 2 2 2\n`, SpriteKind.Player)\ncontroller.moveSprite(mySprite)\n';
    await page.evaluate(() => { const b = Array.from(document.querySelectorAll("[role=tab], [role=menuitem], button")).find(e => /javascript/i.test(e.className + e.title + (e.getAttribute("aria-label") || ""))); b && b.click(); });
    await page.waitForSelector(".monaco-editor textarea", { timeout: 60000, state: "attached" }); await page.waitForTimeout(2500);
    await page.evaluate(s => monaco.editor.getModels().find(m => /main\.ts/.test(m.uri.toString())).setValue(s), src);
    await page.waitForTimeout(6000);
    await page.screenshot({ path: shots + "/arcade-js.png" });
    const simFrame = async () => { for (const f of page.frames()) if (/simulator\.html/.test(f.url()) && await f.locator("canvas").count().catch(() => 0)) return f; };
    if (!await simFrame()) { await page.locator(".simPlay, .play-button, .simulator .play, #boardview .big.play").first().click({ timeout: 5000 }).catch(async () => { await page.getByRole("button", { name: /start|play|run/i }).first().click({ timeout: 5000 }).catch(e => console.log("play:", e.message.slice(0, 150))); }); }
    let f; for (let i = 0; i < 40 && !(f = await simFrame()); i++) await page.waitForTimeout(500);
    ok(!!f, "simulator frame has a screen");
    if (f) {
        const pos = () => f.evaluate(() => { const c = Array.from(document.querySelectorAll("canvas")).sort((a, b) => b.width * b.height - a.width * a.height)[0]; const d = document.createElement("canvas"); d.width = c.width; d.height = c.height; const g = d.getContext("2d"); g.drawImage(c, 0, 0); const p = g.getImageData(0, 0, c.width, c.height).data; let n = 0, x = 0, y = 0; for (let i = 0; i < p.length; i += 4) if (p[i] + p[i + 1] + p[i + 2] > 60) { n++; x += (i / 4) % c.width; y += Math.floor(i / 4 / c.width); } return { size: c.width + "x" + c.height, n, x: n && Math.round(x / n * 10) / 10, y: n && Math.round(y / n * 10) / 10 }; });
        let a = await pos(); for (let i = 0; i < 40 && !a.n; i++) { await page.waitForTimeout(500); a = await pos(); }
        ok(a.n > 20 && a.n < 5000, "sprite is drawn", JSON.stringify(a));
        await f.locator("canvas").first().click({ force: true }).catch(e => console.log("canvas click:", e.message.slice(0, 100)));
        await page.keyboard.down("ArrowRight"); await page.waitForTimeout(500); await page.keyboard.up("ArrowRight");
        const b = await pos();
        ok(b.x > a.x + 10, "arrow right moves the sprite", JSON.stringify(b));
        await page.keyboard.down("ArrowUp"); await page.waitForTimeout(400); await page.keyboard.up("ArrowUp");
        const c = await pos(); ok(c.y < b.y - 10, "arrow up moves the sprite", JSON.stringify(c));
    }
    await page.evaluate(() => { const b = Array.from(document.querySelectorAll("[role=tab], [role=menuitem], button")).find(e => /blocks/i.test(e.className + e.title + (e.getAttribute("aria-label") || "")) && /menu|toggle|tab|item/.test(e.className)); b && b.click(); });
    await page.waitForTimeout(5000);
    const ws = () => page.evaluate(() => Array.from(document.querySelectorAll(".blocklyBlockCanvas")).filter(c => !c.closest(".blocklyFlyout")).map(c => Array.from(c.querySelectorAll("text")).map(x => x.textContent.replace(/\u00a0/g, " ")).join(" ")).join(" "));
    console.log("workspace EN:", await ws());
    await page.screenshot({ path: shots + "/ezyblocks-arcade-en.png" });

    // 2 + 3. Catalan
    where = "ca home";
    await page.goto(base + "?lang=ca"); await idle(); t = await text();
    ok(/Projecte nou/.test(t), "?lang=ca shows Catalan"); ok(await lang() === "ca", "saved as ca");
    console.log("home:", t.replace(/\s+/g, " ").slice(0, 400));
    await page.screenshot({ path: shots + "/arcade-home-ca.png" });
    where = "ca reload"; await page.goto(base); await idle();
    ok(/Projecte nou/.test(await text()), "Catalan stays after a fresh load without ?lang");
    where = "ca editor"; await openProject();
    const ca = await allBlocks("CA");
    let total = 0; const same = [], raw = [];
    for (const [i, k] of Object.keys(ca.res).entries()) {
        const enk = Object.keys(en.res)[i];
        ca.res[k].forEach((b, j) => { total++; if (/[%$]\w|\{id:|\|\|/.test(b)) raw.push(k + ": " + b); if (en.res[enk] && b === en.res[enk][j] && /[a-z]{4}/.test(b)) same.push(k + ": " + b); });
        console.log("  " + enk + " -> " + k + ": " + ca.res[k].slice(0, 60).join("  ;  "));
    }
    ok(total > 60, "blocks read in Catalan", total); ok(!raw.length, "no raw placeholders", raw.join(" / ")); console.log("same as English:", same.join(" / "));
    await page.evaluate(() => { const b = Array.from(document.querySelectorAll("[role=tab], [role=menuitem], button")).find(e => /javascript/i.test(e.className + e.title + (e.getAttribute("aria-label") || ""))); b && b.click(); });
    await page.waitForSelector(".monaco-editor textarea", { timeout: 60000, state: "attached" }); await page.waitForTimeout(2500);
    await page.evaluate(s => monaco.editor.getModels().find(m => /main\.ts/.test(m.uri.toString())).setValue(s), src);
    await page.waitForTimeout(2500);
    await page.evaluate(() => { const b = Array.from(document.querySelectorAll("[role=tab], [role=menuitem], button")).find(e => /blocks/i.test(e.className + e.title + (e.getAttribute("aria-label") || "")) && /menu|toggle|tab|item/.test(e.className)); b && b.click(); });
    await page.waitForTimeout(7000);
    console.log("workspace CA:", await ws());
    ok(/controla|mou/i.test(await ws()), "project blocks in Catalan");
    await page.locator("[role=treeitem]").nth(1).click().catch(() => {}); await page.waitForTimeout(1200);
    await page.screenshot({ path: shots + "/ezyblocks-arcade-ca.png" });

    // 3. switch with the menu, both ways
    where = "switcher";
    await page.goto(base); await idle();
    const pick = async (menu, code) => {
        await page.evaluate(() => { const g = document.querySelector("#settings-dropdown, .settings-dropdown-container, [aria-label*='ettings'], [aria-label*='onfiguració'], [title*='onfiguració'], [title*='ettings']"); (g.querySelector("button") || g).click(); });
        await page.waitForTimeout(700);
        await page.getByText(menu, { exact: true }).last().click(); await page.waitForTimeout(1200);
        await page.screenshot({ path: shots + "/arcade-lang-" + code + ".png" });
        const list = await page.evaluate(() => Array.from(document.querySelectorAll("[data-value],.langoption,.language-picker .card, .ui.card.link")).map(e => e.innerText.replace(/\s+/g, " ").trim()).filter(Boolean));
        return list;
    };
    let list = await pick("Llengua", "ca").catch(e => { console.log(e.message.slice(0, 200)); return []; });
    console.log("language dialog:", list.join(" | "), "\n", (await text()).replace(/\s+/g, " ").slice(-300));
    await page.getByText("English", { exact: true }).last().click(); await page.waitForTimeout(3000); await idle();
    ok(/New Project/.test(await text()), "menu switch to English"); ok(await lang() === "en", "saved as en", await lang());
    await page.reload(); await idle(); ok(/New Project/.test(await text()), "English after reload");
    list = await pick("Language", "en"); await page.getByText("Català", { exact: true }).last().click(); await page.waitForTimeout(3000); await idle();
    ok(/Projecte nou/.test(await text()), "menu switch to Catalan"); ok(await lang() === "ca", "saved as ca");
    await page.reload(); await idle(); ok(/Projecte nou/.test(await text()), "Catalan after reload");
    await page.goto(base + "?lang=nl"); await idle(); ok(/Projecte nou|New Project/.test(await text()), "unsupported ?lang=nl falls back", await lang());
    const rest = await page.evaluate(o => Object.keys(o).map(k => [k, localStorage.getItem(k)]), OTHER);
    ok(rest.every(([k, v]) => OTHER[k] === v), "other language keys untouched", JSON.stringify(rest));

    console.log("hosts:", JSON.stringify(hosts));
    ok(!bad.length, "no failed requests"); bad.slice(0, 30).forEach(x => console.log("   ", x));
    ok(!errors.length, "no script errors"); [...new Set(errors)].slice(0, 30).forEach(x => console.log("   ", x));
    await browser.close();
    console.log(fails.length ? fails.length + " FAILED" : "ALL OK"); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error("CRASH", e); process.exit(2); });
