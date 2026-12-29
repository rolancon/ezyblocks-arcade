/* EzyBlocks Arcade: language selection, EzyCode header logo link & branding overrides.
 * Order: ?lang= in the URL, then the saved choice, then English.
 * The choice lives in its own key, apart from EzyBlocks Beginner, EzyBlocks Plus and ezycode.tech. */
(function () {
    var KEY = "ezyblocks-arcade-lang";
    var LANGS = ["en", "nl", "ca"];
    var EZY_HOME_URL = "https://ezycode.tech/";
    var EZY_ARCADE_URL = "https://ezycode.tech/blocks/arcade/";
    var FOOTER_CA = "EzyBlocks Arcade, d'EzyCode. Basat en Microsoft MakeCode Arcade, (c) Microsoft Corporation, llicència MIT. Sense cap vincle amb Microsoft ni el seu aval.";
    var FOOTER_NL = "EzyBlocks Arcade van EzyCode. Gebaseerd op Microsoft MakeCode Arcade, (c) Microsoft Corporation, MIT-licentie. Niet verbonden aan Microsoft en niet door Microsoft onderschreven.";
    var EN_OVERRIDES = {
        "MakeCode Home": "EzyBlocks Arcade Home",
        "MakeCode {0} Logo, return to home page": "EzyBlocks {0} Logo, return to home page",
        "A MakeCode project": "An EzyBlocks Arcade project",
        "Authorize MakeCode": "Authorize EzyBlocks Arcade",
        "Automatically created from MakeCode.": "Automatically created from EzyBlocks Arcade.",
        "Check out my new MakeCode project!": "Check out my new EzyBlocks Arcade game!",
        "I would like to receive the MakeCode newsletter. ": "I would like to receive the EzyCode newsletter. ",
        "If you already have write permissions to this repository, you may have to authorize the MakeCode App in the {0} organization.": "If you already have write permissions to this repository, you may have to authorize the EzyBlocks Arcade app in the {0} organization.",
        "Initial files for MakeCode project": "Initial files for EzyBlocks Arcade project",
        "Initialize GitHub repository for MakeCode?": "Initialize GitHub repository for EzyBlocks Arcade?",
        "Leave Feedback for Microsoft": "Leave Feedback",
        "MakeCode extension for my gadget": "EzyBlocks extension for my gadget",
        "Open Microsoft MakeCode forum": "Open EzyCode website",
        "Put something like 'MakeCode {0}' in description": "Put something like 'EzyBlocks {0}' in description",
        "Share to MakeCode Arcade Kiosk": "Share to Arcade Kiosk",
        "The URL will start the MakeCode editor in your tutorial.": "The URL will start the EzyBlocks Arcade editor in your tutorial.",
        "The code you're trying to paste is from a different version of Microsoft MakeCode. Pasting it may cause issues with your current project. Are you sure you want to continue?": "The code you're trying to paste is from a different version of EzyBlocks Arcade. Pasting it may cause issues with your current project. Are you sure you want to continue?",
        "The content below is provided by a user, and is not endorsed by Microsoft.": "The content below is provided by a user, and is not endorsed by EzyCode.",
        "This item was saved with MakeCode {0} (PXT {1}). You are using {2} (PXT {3}). Items from another release or beta may not work here. Add it anyway?": "This item was saved with {0} (PXT {1}). You are using {2} (PXT {3}). Items from another release or beta may not work here. Add it anyway?",
        "This repository can be added as an **extension** in MakeCode.": "This repository can be added as an **extension** in EzyBlocks Arcade.",
        "To edit this repository in MakeCode.": "To edit this repository in EzyBlocks Arcade.",
        "User-provided extension are not endorsed by Microsoft.": "User-provided extensions are not endorsed by EzyCode.",
        "User-provided extension, not endorsed by Microsoft.": "User-provided extension, not endorsed by EzyCode.",
        "We need to add a few files to your GitHub repository https://github.com/{0} to make it work with MakeCode.": "We need to add a few files to your GitHub repository https://github.com/{0} to make it work with EzyBlocks Arcade.",
        "Microsoft MakeCode Arcade": "EzyBlocks Arcade",
        "Develop your programming skills by quickly creating and modding retro arcade games with Blocks and JavaScript in the MakeCode editor": "Develop your programming skills by quickly creating and modding retro arcade games with Blocks, JavaScript and Python in EzyBlocks Arcade",
        "Sprites are 2D characters and objects used in all MakeCode Arcade games. Click and drag to draw your own sprite.": "Sprites are 2D characters and objects used in all EzyBlocks Arcade games. Click and drag to draw your own sprite.",
        "{id:hardware-description}ARCADE is a programmable gamepad for use with MakeCode Arcade.": "ARCADE is a programmable gamepad for use with EzyBlocks Arcade.",
        "{id:hardware-description}ELECFREAKS micro:bit expansion board for MakeCode Arcade, DIY Programmable Game Console, and STEM Education Kit.": "ELECFREAKS micro:bit expansion board for EzyBlocks Arcade, DIY Programmable Game Console, and STEM Education Kit.",
        "{id:hardware-description}micro:bit display shield for MakeCode Arcade": "micro:bit display shield for EzyBlocks Arcade",
        "MQTT for MakeCode - beta": "MQTT for EzyBlocks - beta"
    };
    var norm = function (l) {
        l = String(l || "").toLowerCase().split(/[-_]/)[0];
        return LANGS.indexOf(l) >= 0 ? l : null;
    };
    var saved = function () {
        try { return norm(window.localStorage.getItem(KEY)); } catch (e) { return null; }
    };
    var save = function (l) {
        try { window.localStorage.setItem(KEY, l); } catch (e) { /* storage unavailable */ }
    };
    var reflect = function (l) {
        try {
            var url = new URL(window.location.href);
            if (url.searchParams.get("lang") === l) return;
            url.searchParams.set("lang", l);
            window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
        } catch (e) { /* ignore */ }
    };
    var fromUrl = norm(new URLSearchParams(window.location.search).get("lang"));
    var current = fromUrl || saved() || "en";
    if (fromUrl) save(fromUrl);
    reflect(current);
    document.documentElement.lang = current;

    // Make the top-left EzyCode wordmark / mobile logo navigate to ezycode.tech (matching Beginner & Plus).
    // Leave the sibling .ui.item.logo.brand ("EzyBlocks Arcade" pill) untouched so it keeps its return-to-home behaviour.
    var ORG_SEL = "#mainmenu .ui.item.logo.organization";
    var enhanceOrgLogo = function () {
        var nodes = document.querySelectorAll(ORG_SEL + ":not([data-ezy-link])");
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            el.setAttribute("data-ezy-link", "1");
            el.removeAttribute("aria-hidden");
            el.setAttribute("role", "link");
            el.setAttribute("tabindex", "0");
            el.setAttribute("title", "ezycode.tech");
            el.setAttribute("aria-label", "EzyCode — ezycode.tech");
        }
    };
    document.addEventListener("click", function (ev) {
        var target = ev.target && ev.target.closest ? ev.target.closest(ORG_SEL) : null;
        if (!target) return;
        ev.preventDefault();
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey) {
            window.open(EZY_HOME_URL, "_blank", "noopener");
        } else {
            window.location.href = EZY_HOME_URL;
        }
    });
    document.addEventListener("keydown", function (ev) {
        if (ev.key !== "Enter" && ev.key !== " ") return;
        var target = ev.target && ev.target.closest ? ev.target.closest(ORG_SEL) : null;
        if (!target) return;
        ev.preventDefault();
        window.location.href = EZY_HOME_URL;
    });
    // Clicking anywhere on the yellow "EzyBlocks Arcade" pill reloads the editor in the current language
    // (instead of MakeCode's go-home flow, which could drop ?lang= and ask to save).
    var PILL_SEL = "#mainmenu .ui.item.logo.brand";
    var reloadEditor = function () {
        try {
            var url = new URL(window.location.href);
            url.searchParams.delete("locale");
            url.searchParams.set("lang", current);
            url.hash = "";
            var next = url.pathname + url.search;
            if (next === window.location.pathname + window.location.search && !window.location.hash) {
                window.location.reload();
            } else {
                window.location.href = next;
            }
        } catch (e) {
            window.location.reload();
        }
    };
    var pillFromEvent = function (ev) {
        if (ev.target && ev.target.closest) {
            var hit = ev.target.closest(PILL_SEL);
            if (hit) return hit;
        }
        // padding around the pill belongs to the pill too
        var brand = document.querySelector(PILL_SEL);
        if (!brand || typeof ev.clientX !== "number") return null;
        var r = brand.getBoundingClientRect();
        if (r.width && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) return brand;
        return null;
    };
    document.addEventListener("click", function (ev) {
        if (!pillFromEvent(ev)) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        reloadEditor();
    }, true);
    document.addEventListener("keydown", function (ev) {
        if (ev.key !== "Enter" && ev.key !== " ") return;
        var t = ev.target && ev.target.closest ? ev.target.closest(PILL_SEL) : null;
        if (!t) return;
        ev.preventDefault();
        ev.stopPropagation();
        reloadEditor();
    }, true);
    var initOrgObserver = function () {
        enhanceOrgLogo();
        if (typeof MutationObserver === "function" && document.body) {
            new MutationObserver(enhanceOrgLogo).observe(document.body, { childList: true, subtree: true });
        }
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initOrgObserver, { once: true });
    } else {
        initOrgObserver();
    }

    window.ezyLang = {
        key: KEY,
        get: function () { return current; },
        // Point the editor's own language preference at our key instead of a site-wide cookie.
        install: function (pxt) {
            var setTarget = pxt.setAppTarget;
            pxt.setAppTarget = function (t) {
                if (t && t.appTheme) {
                    t.appTheme.organizationWideLogo = "/blocks/arcade/docs/static/ezy/wordmark.svg?v=20261223a";
                    t.appTheme.organizationLogo = "/blocks/arcade/docs/static/ezy/logo.svg?v=20261223a";
                    t.appTheme.docMenu = [];
                    t.appTheme.embedUrl = EZY_ARCADE_URL;
                    delete t.appTheme.privacyUrl;
                    delete t.appTheme.termsOfUseUrl;
                    if (current === "ca") t.appTheme.copyrightText = FOOTER_CA;
                    if (current === "nl") t.appTheme.copyrightText = FOOTER_NL; // target settings have no translation of their own
                }
                return setTarget.apply(this, arguments);
            };
            if (pxt.Util && typeof pxt.Util.setLocalizedStrings === "function") {
                var origSetLoc = pxt.Util.setLocalizedStrings;
                pxt.Util.setLocalizedStrings = function (map) {
                    if (current === "en") {
                        var merged = Object.assign({}, EN_OVERRIDES, map || {});
                        return origSetLoc.call(this, merged);
                    }
                    return origSetLoc.call(this, map);
                };
                if (current === "en") {
                    pxt.Util.setLocalizedStrings({});
                }
            }
            // there is no region service on this site; without this the editor logs an error at startup
            pxt.Cloud.initRegionAsync = function () { return Promise.resolve(); };
            pxt.Cloud.getRegion = function () { return "unknown"; };
            pxt.BrowserUtils.getCookieLang = function () { return current; };
            pxt.BrowserUtils.setCookieLang = function (l) {
                current = norm(l) || "en";
                save(current);
                reflect(current);
            };
        }
    };
})();
