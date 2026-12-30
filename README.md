# EzyBlocks Arcade

**EzyBlocks Arcade** is [EzyCode](https://ezycode.tech)'s MakeCode Arcade-based blocks editor for building retro arcade games with blocks, JavaScript, and Python.

- Live editor: <https://ezycode.tech/blocks/arcade/>
- Catalan direct link: <https://ezycode.tech/blocks/arcade/?lang=ca>
- Languages included: **English (`en`, default)** and **Català (`ca`)** — 100% translated (**5,894 / 5,894** strings: 2,748 UI, 274 target, 2 simulator, 2,870 library/block strings).

## Language Selection

Language selection is handled by `overlay/site/ezy-lang.js`:

1. `?lang=en` or `?lang=ca` in the URL (saved to `localStorage`)
2. Previously saved preference in `localStorage` under `ezyblocks-arcade-lang` (isolated from `ezyblocks-beginner-lang`, `-snap-setting-language`, and `ezycode-lang`)
3. Default: **English (`en`)**

Users can also switch between **English** and **Català** anytime via the editor's Settings → Language / Configuració → Llengua menu.

## Repository Layout

- `ezyblocks.config.json` — target branding, route (`/blocks/arcade`), colors, and static build configuration
- `translations/en/` & `translations/ca/` — English source strings and full Catalan translations (`ui.json`, `target.json`, `sim.json`, `libs.json`)
- `locales/ca/` — MakeCode `staticpkg` locale bundle generated from `translations/ca/`
- `overlay/` — EzyCode logos, favicon, simulator wrapper, and `ezy-lang.js`
- `scripts/validate-ca.mjs` — validates 100% Catalan coverage and MakeCode block placeholder integrity
- `scripts/build.mjs` — clones upstream `microsoft/pxt-arcade` `v4.2.2`, applies config/overlays/locales, runs `pxt staticpkg`, and outputs the static site to `site/`
- `verify/verify.cjs` — automated Playwright/Chromium end-to-end verification (EN/CA UI, toolbox blocks, simulator movement, language switching, persistence, zero console/HTTP errors)
- `EZYBLOCKS-ARCADE-NOTICE.md` & `LICENSE` — MIT license and upstream attribution

## Building & Verifying

```bash
# Validate Catalan translations
node scripts/validate-ca.mjs

# Full static build -> site/
node scripts/build.mjs

# Re-run post-processing only
node scripts/build.mjs --post

# Run browser verification against a live or local URL
node verify/verify.cjs https://ezycode.tech/blocks/arcade/ /tmp/shots
```

## Tutorials

The home screen has an **Open tutorial** button (Dutch: **Tutorial openen**, Catalan: **Obre un tutorial**) in the welcome banner, next to the start button. The **Import** button for projects stays as it is. It opens a MakeCode-format tutorial file (`.md`) from the user's own computer. The file is read in the browser and is never uploaded. A `.md` file chosen with **Import**, or dropped on the page, opens as a tutorial in the same way. If a project file is chosen with the tutorial button, a message points to **Import**. The same action is in the editor's settings menu.

Tutorials can embed images as `![description](data:image/png;base64,...)`. Put `### @explicitHints true` at the top of such a tutorial so the images and the text after them stay visible in each step.

Hosted tutorials are served from `docs/ezy/` on the web server and are not part of this repository or its build. A later deploy of the editor must keep that folder on the server.

## License & Upstream Attribution

EzyBlocks Arcade is licensed under the **MIT License** — see [`LICENSE`](LICENSE) and [`EZYBLOCKS-ARCADE-NOTICE.md`](EZYBLOCKS-ARCADE-NOTICE.md).

Based on **Microsoft MakeCode Arcade** (<https://arcade.makecode.com>, `microsoft/pxt-arcade` `v4.2.2`), Copyright © Microsoft Corporation. EzyBlocks Arcade and EzyCode are independent projects and are **not affiliated with, endorsed by, or sponsored by Microsoft Corporation**.

## Contributors

- [rolancon](https://github.com/rolancon)
- Grok Bot
