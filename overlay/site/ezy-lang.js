/* EzyBlocks Arcade: language selection.
 * Order: ?lang= in the URL, then the saved choice, then English.
 * The choice lives in its own key, apart from EzyBlocks Beginner, EzyBlocks Plus and ezycode.tech. */
(function () {
    var KEY = "ezyblocks-arcade-lang";
    var LANGS = ["en", "ca"];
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
