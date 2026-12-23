/* EzyBlocks Arcade: language selection & EzyCode header logo link.
 * Order: ?lang= in the URL, then the saved choice, then English.
 * The choice lives in its own key, apart from EzyBlocks Beginner, EzyBlocks Plus and ezycode.tech. */
(function () {
    var KEY = "ezyblocks-arcade-lang";
    var LANGS = ["en", "ca"];
    var EZY_HOME_URL = "https://ezycode.tech/";
    var FOOTER_CA = "EzyBlocks Arcade, d'EzyCode. Basat en Microsoft MakeCode Arcade, (c) Microsoft Corporation, llicència MIT. Sense cap vincle amb Microsoft ni el seu aval.";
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
                    if (current === "ca") t.appTheme.copyrightText = FOOTER_CA; // target settings have no translation of their own
                }
                return setTarget.apply(this, arguments);
            };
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
