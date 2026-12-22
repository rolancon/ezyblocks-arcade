# EzyBlocks Arcade — License & Attribution Notice

**EzyBlocks Arcade** is EzyCode's MakeCode Arcade-based retro game blocks editor (<https://ezycode.tech/blocks/arcade/>), enabling kids and learners to build retro arcade games with blocks, JavaScript, and Python.

## License

EzyBlocks Arcade is licensed under the **MIT License** — see [`LICENSE`](LICENSE), the same license as upstream Microsoft MakeCode Arcade (`microsoft/pxt-arcade`). All upstream copyright and license notices are preserved intact.

## Upstream Attribution & Non-affiliation

EzyBlocks Arcade is a modified static build of **Microsoft MakeCode Arcade** (<https://arcade.makecode.com>, upstream repository <https://github.com/microsoft/pxt-arcade>, tag `v4.2.2` / npm `pxt-arcade@4.2.2`), Copyright © Microsoft Corporation.

EzyBlocks Arcade and EzyCode are independent projects by EzyCode (<https://ezycode.tech>). They are **not affiliated with, endorsed by, or sponsored by Microsoft Corporation or the Microsoft MakeCode team**.

## Modifications

- Added a complete **Catalan (`ca`)** translation (`translations/ca/` & `locales/ca/`, **5,894 / 5,894** strings: 2,748 UI, 274 target, 2 simulator, and 2,870 library/block strings), validated against English source placeholders via `scripts/validate-ca.mjs`.
- Configured available languages to **English (`en`, default)** and **Català (`ca`)**, with language selection in `overlay/site/ezy-lang.js`: `?lang=` URL parameter takes precedence, saved to its own `localStorage` key (`ezyblocks-arcade-lang`, isolated from EzyBlocks Beginner, EzyBlocks Plus, and `ezycode.tech`), defaulting to English (`en`).
- Applied EzyCode branding (header palette, favicon, logo, localized attribution footer) and stripped unused cloud/telemetry/Crowdin/multiplayer/kiosk modules for clean subpath static hosting at `/blocks/arcade`.
