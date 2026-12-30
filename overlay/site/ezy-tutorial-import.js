/* EzyBlocks Arcade: open a MakeCode-format tutorial (.md) from the user's own computer (EN / NL / CA).
 * The file is read with FileReader inside the browser and opened with the editor's own tutorial code.
 * It is never uploaded. Only lesson 1 stays hosted on the site (#tutorial:/ezy/...). */
(function () {
    "use strict";

    var MAX_BYTES = 1024 * 1024; // tutorials are text; lesson 1 is about 6 KB
    var MARKER = "ezy-local:";   // stored as the tutorial id of locally opened tutorials

    var COPY = {
        en: {
            button: "Open tutorial",
            buttonTitle: "Open a tutorial (.md) from your computer",
            hint: "Follow a lesson step by step",
            errProject: "This looks like a project, not a tutorial. To open a project, use the Import button.",
            menu: "Open tutorial from computer...",
            errType: "Please choose a tutorial file that ends in .md.",
            errSize: "This file is too big to be a tutorial. A tutorial file is small, usually less than 1 MB.",
            errEmpty: "This file is empty.",
            errInvalid: "This is not a tutorial that EzyBlocks Arcade can open. Choose a tutorial file (.md) from EzyCode.",
            errRead: "This file could not be read. Please try again.",
            errEditor: "The editor is still loading. Please wait a moment and try again.",
            close: "OK"
        },
        nl: {
            button: "Tutorial openen",
            buttonTitle: "Open een tutorial (.md) van je computer",
            hint: "Volg een les stap voor stap",
            errProject: "Dit lijkt een project, geen tutorial. Gebruik de knop Importeren om een project te openen.",
            menu: "Tutorial openen van computer...",
            errType: "Kies een tutorialbestand dat eindigt op .md.",
            errSize: "Dit bestand is te groot voor een tutorial. Een tutorialbestand is klein, meestal minder dan 1 MB.",
            errEmpty: "Dit bestand is leeg.",
            errInvalid: "Dit is geen tutorial die EzyBlocks Arcade kan openen. Kies een tutorialbestand (.md) van EzyCode.",
            errRead: "Dit bestand kon niet worden gelezen. Probeer het nog eens.",
            errEditor: "De editor is nog aan het laden. Wacht even en probeer het nog eens.",
            close: "OK"
        },
        ca: {
            button: "Obre un tutorial",
            buttonTitle: "Obre un tutorial (.md) del teu ordinador",
            hint: "Segueix una lliçó pas a pas",
            errProject: "Això sembla un projecte, no un tutorial. Fes servir el botó Importa per obrir un projecte.",
            menu: "Obre un tutorial de l\u2019ordinador...",
            errType: "Tria un fitxer de tutorial que acabi en .md.",
            errSize: "Aquest fitxer \u00e9s massa gran per ser un tutorial. Un fitxer de tutorial \u00e9s petit, normalment menys d\u20191 MB.",
            errEmpty: "Aquest fitxer \u00e9s buit.",
            errInvalid: "Aix\u00f2 no \u00e9s un tutorial que l\u2019EzyBlocks Arcade pugui obrir. Tria un fitxer de tutorial (.md) d\u2019EzyCode.",
            errRead: "No s\u2019ha pogut llegir aquest fitxer. Torna-ho a provar.",
            errEditor: "L\u2019editor encara s\u2019est\u00e0 carregant. Espera un moment i torna-ho a provar.",
            close: "D\u2019acord"
        }
    };

    var getLang = function () {
        var l = "";
        if (window.ezyLang && typeof window.ezyLang.get === "function") l = window.ezyLang.get();
        else l = document.documentElement.lang || "en";
        l = String(l).toLowerCase();
        if (l.indexOf("ca") === 0) return "ca";
        if (l.indexOf("nl") === 0) return "nl";
        return "en";
    };
    var t = function (key) { return (COPY[getLang()] || COPY.en)[key]; };

    // ---------------------------------------------------------------- editor access
    var findApp = function () {
        var root = document.getElementById("root") || document.body;
        var nodes = [root].concat(Array.prototype.slice.call(root.querySelectorAll("*")));
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            var keys = Object.keys(el);
            var key = null;
            for (var j = 0; j < keys.length; j++) {
                if (keys[j].indexOf("__reactFiber$") === 0 || keys[j].indexOf("__reactInternalInstance$") === 0) { key = keys[j]; break; }
            }
            if (!key) continue;
            var f = el[key];
            while (f) {
                var s = f.stateNode;
                if (s && typeof s === "object" && typeof s.importTutorialAsync === "function" &&
                    typeof s.createProjectAsync === "function" && s.state) return s;
                f = f.return;
            }
        }
        return null;
    };

    // ---------------------------------------------------------------- cleaning untrusted markdown
    // Only inline (data:) raster images are kept. Anything that would be loaded from a server
    // (relative paths, http(s), protocol-relative, SVG data) is replaced by the alt text.
    var isInlineImage = function (url) {
        return /^data:image\/(png|jpeg|jpg|gif|webp);base64,[a-z0-9+/=\s]*$/i.test(String(url || "").trim());
    };
    var altText = function (alt) {
        alt = String(alt || "").trim();
        return alt ? "(" + alt + ")" : "";
    };
    var sanitizeMarkdown = function (md) {
        md = String(md).replace(/\r\n?/g, "\n");
        // ```package blocks can add GitHub/cloud extensions, which the editor would download
        md = md.replace(/^[ \t]*`{3,}[ \t]*package\b[^\n]*\n[\s\S]*?\n[ \t]*`{3,}[ \t]*$/gim, "");
        // raw HTML that can load or run things
        md = md.replace(/<\s*(script|iframe|object|embed|link|meta|base|form|video|audio|source|track|svg|math|style)\b[\s\S]*?<\s*\/\s*\1\s*>/gi, "");
        md = md.replace(/<\s*\/?\s*(script|iframe|object|embed|link|meta|base|form|video|audio|source|track|svg|math|style)\b[^>]*>/gi, "");
        md = md.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
        md = md.replace(/(href|src)\s*=\s*(["']?)\s*(javascript|vbscript):/gi, "$1=$2blocked:");
        // <img ...> tags: drop the whole tag unless the image is inline
        md = md.replace(/<img\b[^>]*>/gi, function (tag) {
            var m = /\ssrc\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i.exec(tag);
            var url = m ? m[1].replace(/^["']|["']$/g, "") : "";
            if (isInlineImage(url)) return tag;
            var a = /\salt\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i.exec(tag);
            return a ? altText(a[1].replace(/^["']|["']$/g, "")) : "";
        });
        // markdown images ![alt](url)
        md = md.replace(/!\[([^\]]*)\]\(\s*<?([^\s)>]*)>?(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g, function (all, alt, url) {
            if (isInlineImage(url)) return all;
            return altText(alt);
        });
        // reference style images ![alt][ref] and ![alt][]
        md = md.replace(/!\[([^\]]*)\]\[([^\]]*)\]/g, function (all, alt) { return altText(alt); });
        // inline CSS url(...)
        md = md.replace(/url\(\s*(['"]?)([^)'"]*)\1\s*\)/gi, function (all, q, url) { return isInlineImage(url) ? all : "none"; });
        // bare YouTube/Vimeo links on their own line are turned into embedded players by the editor
        md = md.replace(/^[ \t]*https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\/\S*[ \t]*$/gim, "");
        return md;
    };

    var checkTutorial = function (md) {
        if (!md || !md.trim()) return "errEmpty";
        if (md.indexOf("\u0000") >= 0) return "errInvalid";
        var ctrl = md.match(/[\u0001-\u0008\u000B\u000C\u000E-\u001F]/g);
        if (ctrl && ctrl.length > 2) return "errInvalid";
        if (/^\s*#\s*Not found/i.test(md)) return "errInvalid";
        if (!/^##[^#]/m.test(md)) return "errInvalid"; // MakeCode tutorials have step headings "## ..."
        if (!window.pxt || !pxt.tutorial || typeof pxt.tutorial.parseTutorial !== "function") return "errEditor";
        var parsed;
        try { parsed = pxt.tutorial.parseTutorial(md); } catch (e) { return "errInvalid"; }
        if (!parsed || !parsed.steps || !parsed.steps.length) return "errInvalid";
        return parsed;
    };

    // ---------------------------------------------------------------- messages
    var showMessage = function (text) {
        var old = document.getElementById("ezy-tutorial-msg");
        if (old) old.remove();
        var overlay = document.createElement("div");
        overlay.id = "ezy-tutorial-msg";
        overlay.className = "ezy-tutorial-msg";
        overlay.setAttribute("role", "alertdialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-labelledby", "ezy-tutorial-msg-text");
        var box = document.createElement("div");
        box.className = "ezy-tutorial-msg__box";
        var p = document.createElement("p");
        p.id = "ezy-tutorial-msg-text";
        p.textContent = text;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ezy-tutorial-msg__ok";
        btn.textContent = t("close");
        var close = function () { overlay.remove(); };
        btn.addEventListener("click", close);
        overlay.addEventListener("keydown", function (ev) { if (ev.key === "Escape") close(); });
        overlay.addEventListener("click", function (ev) { if (ev.target === overlay) close(); });
        box.appendChild(p);
        box.appendChild(btn);
        overlay.appendChild(box);
        document.body.appendChild(overlay);
        btn.focus();
    };

    // ---------------------------------------------------------------- opening
    var openMarkdown = async function (md, fileName) {
        var app = findApp();
        if (!app || !window.pxt || !pxt.tutorial) { showMessage(t("errEditor")); return false; }
        var clean = sanitizeMarkdown(md);
        var parsed = checkTutorial(clean);
        if (typeof parsed === "string") { showMessage(t(parsed)); return false; }
        try {
            var opts = pxt.tutorial.getTutorialOptions(clean, "untitled", "untitled", "", false);
            var title = String(parsed.title || String(fileName || "").replace(/\.md$/i, "") || "Tutorial").trim().slice(0, 80);
            opts.options.tutorial = MARKER + title;
            opts.options.tutorialName = title;
            if (app.hintManager && app.hintManager.clearViewedHints) app.hintManager.clearViewedHints();
            // same as the editor's own importTutorialAsync, but with the tutorial title as project name
            // and without any dependencies parsed from the file
            await app.createProjectAsync({ name: title, tutorial: opts.options, preferredEditor: opts.editor, dependencies: undefined });
            return true;
        } catch (e) {
            try { console.warn("EzyBlocks Arcade: could not open local tutorial", e); } catch (x) { /* ignore */ }
            showMessage(t("errInvalid"));
            return false;
        }
    };

    var isProjectName = function (name) {
        return /\.(png|hex|uf2|json|zip|mkcd)$/i.test(name || "");
    };

    var handleFile = function (file) {
        if (!file) return;
        if (!/\.md$/i.test(file.name || "")) {
            showMessage(isProjectName(file.name) ? t("errProject") : t("errType"));
            return;
        }
        if (file.size > MAX_BYTES) { showMessage(t("errSize")); return; }
        if (file.size === 0) { showMessage(t("errEmpty")); return; }
        var reader = new FileReader();
        reader.onerror = function () { showMessage(t("errRead")); };
        reader.onload = function () {
            var text;
            try { text = new TextDecoder("utf-8", { fatal: true }).decode(reader.result); }
            catch (e) { showMessage(t("errInvalid")); return; }
            if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
            openMarkdown(text, file.name);
        };
        reader.readAsArrayBuffer(file);
    };

    var input = null;
    var pickFile = function () {
        if (!input) {
            input = document.createElement("input");
            input.type = "file";
            input.id = "ezy-tutorial-file";
            input.accept = ".md,text/markdown";
            input.setAttribute("aria-hidden", "true");
            input.tabIndex = -1;
            input.style.display = "none";
            input.addEventListener("change", function () {
                var f = input.files && input.files[0];
                input.value = "";
                handleFile(f);
            });
            document.body.appendChild(input);
        }
        input.click();
    };

    // ---------------------------------------------------------------- buttons
    var ICON = '<svg class="ezy-tutorial-icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">' +
        '<path d="M10 4.2C8.4 3 6.2 2.6 3 2.8v12.4c3.2-.2 5.4.2 7 1.4 1.6-1.2 3.8-1.6 7-1.4V2.8c-3.2-.2-5.4.2-7 1.4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M10 4.2v12.4" stroke="currentColor" stroke-width="1.6"/></svg>';

    var applyButtonText = function (btn) {
        btn.setAttribute("data-lang", getLang());
        btn.title = t("buttonTitle");
        btn.setAttribute("aria-label", t("button") + ". " + t("hint"));
        var label = btn.querySelector(".ezy-tutorial-btn__label");
        var hint = btn.querySelector(".ezy-tutorial-btn__hint");
        if (label) label.textContent = t("button");
        if (hint) hint.textContent = t("hint");
    };
    var ensureHomeButton = function () {
        // Remove the earlier button that sat next to Import in the projects row.
        var old = document.querySelector("#homescreen .import-dialog-btn#ezy-tutorial-open");
        if (old) old.remove();
        var actions = document.querySelector("#ezy-home-hero .ezy-home-hero__actions");
        if (!actions) return;
        var existing = actions.querySelector("#ezy-tutorial-open");
        if (existing) {
            if (existing.getAttribute("data-lang") !== getLang()) applyButtonText(existing);
            return;
        }
        var btn = document.createElement("button");
        btn.type = "button";
        btn.id = "ezy-tutorial-open";
        btn.className = "ezy-tutorial-btn";
        btn.innerHTML = ICON + '<span class="ezy-tutorial-btn__text"><span class="ezy-tutorial-btn__label"></span><span class="ezy-tutorial-btn__hint"></span></span>';
        applyButtonText(btn);
        btn.addEventListener("click", function (ev) { ev.preventDefault(); pickFile(); });
        actions.appendChild(btn);
    };

    // A .md file chosen with Import, or dropped on the page, opens as a tutorial
    // through the same checks as the tutorial button.
    var routeMarkdown = function (ev, files) {
        if (!files || files.length !== 1 || !/\.md$/i.test(files[0].name || "")) return false;
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        handleFile(files[0]);
        return true;
    };
    document.addEventListener("change", function (ev) {
        var el = ev.target;
        if (!el || el.tagName !== "INPUT" || el.type !== "file" || el.id === "ezy-tutorial-file") return;
        if (routeMarkdown(ev, el.files)) el.value = "";
    }, true);
    document.addEventListener("drop", function (ev) {
        var files = ev.dataTransfer && ev.dataTransfer.files;
        routeMarkdown(ev, files);
    }, true);

    var applyMenuText = function (li) {
        li.setAttribute("data-lang", getLang());
        li.title = t("menu");
        var label = li.querySelector(".common-button-label");
        if (label) label.textContent = t("menu");
    };
    var ensureMenuItem = function () {
        var menu = document.getElementById("settings-menuitem-menu");
        if (!menu) return;
        var existing = menu.querySelector("#ezy-tutorial-open-menu");
        if (existing) {
            if (existing.getAttribute("data-lang") !== getLang()) applyMenuText(existing);
            return;
        }
        var li = document.createElement("li");
        li.id = "ezy-tutorial-open-menu";
        li.className = "common-menu-dropdown-item common-button ezy-tutorial-menu-item";
        li.setAttribute("role", "menuitem");
        li.tabIndex = -1;
        li.innerHTML = '<span class="common-button-flex">' + ICON + '<span class="common-button-label"></span></span>';
        applyMenuText(li);
        var activate = function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            var gear = document.getElementById("settings-menuitem");
            if (gear) gear.click(); // close the menu
            pickFile();
        };
        li.addEventListener("click", activate);
        li.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") activate(ev); });
        menu.insertBefore(li, menu.firstChild);
    };

    var scheduled = false;
    var scheduleEnsure = function () {
        if (scheduled) return;
        scheduled = true;
        var run = function () {
            scheduled = false;
            ensureHomeButton();
            ensureMenuItem();
        };
        if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(run);
        else setTimeout(run, 16);
    };

    var start = function () {
        ensureHomeButton();
        if (typeof MutationObserver === "function" && document.body) {
            new MutationObserver(scheduleEnsure).observe(document.body, { childList: true, subtree: true });
        }
    };

    window.ezyTutorialImport = { openMarkdown: openMarkdown, handleFile: handleFile, sanitizeMarkdown: sanitizeMarkdown, maxBytes: MAX_BYTES };

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
    else start();
})();
