/* EzyBlocks Arcade: release-keyed cache invalidation & service worker updates.
 * Keeps returning visitors on the latest build without touching local projects (IndexedDB)
 * or language/editor preferences. */
(function () {
    var RELEASE_KEY = "ezyblocks-arcade-release";
    var cfg = window.pxtConfig || {};
    var relId = cfg.pxtRelId || "";

    // Purge stale cached targetconfig (and any old Cache Storage buckets) when the release changes.
    if (relId) {
        try {
            var prev = window.localStorage.getItem(RELEASE_KEY);
            if (prev !== relId) {
                window.localStorage.removeItem("arcade/targetconfig");
                window.localStorage.setItem(RELEASE_KEY, relId);
                if ("caches" in window && typeof window.caches.keys === "function") {
                    window.caches.keys().then(function (keys) {
                        return Promise.all(keys.map(function (k) {
                            if ((k.indexOf("ezyblocks-arcade;") === 0 || k.indexOf("makecode;") === 0) && k.slice(-relId.length - 1) !== ";" + relId) {
                                return window.caches.delete(k);
                            }
                            return Promise.resolve();
                        }));
                    }).catch(function () {});
                }
            }
        } catch (e) { /* storage unavailable */ }
    }

    function appendVersion(url) {
        if (!relId || typeof url !== "string" || /[?&]v=/.test(url)) return url;
        return url + (url.indexOf("?") >= 0 ? "&" : "?") + "v=" + encodeURIComponent(relId);
    }

    window.ezyRelease = {
        id: relId,
        install: function (pxt) {
            if (!pxt || !relId) return;

            // Always fetch targetconfig.json with ?v=<pxtRelId> so HTTP cache cannot serve a stale copy.
            if (pxt.Cloud && typeof pxt.Cloud.downloadTargetConfigAsync === "function") {
                var origDownload = pxt.Cloud.downloadTargetConfigAsync;
                pxt.Cloud.downloadTargetConfigAsync = function () {
                    if (!pxt.Cloud.isOnline()) return Promise.resolve(undefined);
                    var wc = pxt.webConfig || window.pxtConfig || {};
                    if (wc.isStatic) {
                        var prefix = wc.relprefix || "/blocks/arcade/";
                        var url = appendVersion(prefix + "targetconfig.json");
                        return pxt.Util.httpGetJsonAsync(url).catch(function () { return undefined; });
                    }
                    return origDownload.apply(this, arguments);
                };
            }

            // Version-tag locale JSON fetches under our route so translation updates never stall in HTTP cache.
            if (pxt.Util && typeof pxt.Util.httpGetJsonAsync === "function") {
                var origGetJson = pxt.Util.httpGetJsonAsync;
                pxt.Util.httpGetJsonAsync = function (url) {
                    if (typeof url === "string" && url.indexOf("/locales/") >= 0) {
                        url = appendVersion(url);
                    }
                    return origGetJson.call(this, url);
                };
            }

            // Separately hosted tutorials can change without a new editor release.
            if (pxt.Cloud && typeof pxt.Cloud.markdownAsync === "function") {
                var origMarkdown = pxt.Cloud.markdownAsync;
                pxt.Cloud.markdownAsync = function (docid, locale, propagateExceptions, downloadTutorialBundle) {
                    var self = this;
                    var args = arguments;
                    var web = pxt.webConfig || {};
                    if (!web.isStatic || typeof docid !== "string" || !/^\/?ezy\/[^?#]+\.md$|^\/?ezy\/[^/?#]+$/.test(docid)) {
                        return origMarkdown.apply(this, args);
                    }
                    var filename = docid.replace(/^\//, "");
                    if (!/\.md$/.test(filename)) filename += ".md";
                    var prefix = web.relprefix || cfg.relprefix || "/blocks/arcade/";
                    return fetch(prefix + "docs/" + filename, { cache: "no-cache" }).then(function (resp) {
                        if (!resp.ok) {
                            var error = new Error("HTTP " + resp.status);
                            error.http = true;
                            throw error;
                        }
                        return resp.text();
                    }).catch(function (error) {
                        if (error && error.http) {
                            if (propagateExceptions) throw error;
                            return "";
                        }
                        return origMarkdown.apply(self, args);
                    });
                };
            }

            // Register our release-versioned service worker (pxt skips registration when isStatic is true).
            var swUrl = (pxt.webConfig && pxt.webConfig.serviceworkerjs) || cfg.serviceworkerjs;
            var scope = (pxt.webConfig && pxt.webConfig.relprefix) || cfg.relprefix || "/blocks/arcade/";
            var isLocal = pxt.BrowserUtils && pxt.BrowserUtils.isLocalHost && pxt.BrowserUtils.isLocalHost(true);
            if ("serviceWorker" in navigator && swUrl && !isLocal) {
                var registerSw = function () {
                    navigator.serviceWorker.register(swUrl, {
                        scope: scope,
                        updateViaCache: "none"
                    }).then(function (reg) {
                        if (reg && typeof reg.update === "function") reg.update().catch(function () {});
                    }).catch(function () {});
                };
                if (document.readyState === "complete") registerSw();
                else window.addEventListener("load", registerSw, { once: true });
            }
        }
    };
})();
