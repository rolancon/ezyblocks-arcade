/* EzyBlocks Arcade — EzyCode retro-arcade home screen hero banner (EN / NL / CA). */
(function () {
    var COPY = {
        en: {
            kicker: "EZYCODE \u2022 RETRO ARCADE",
            headline: "Make your own arcade games",
            subtitle: "Build playable retro games with blocks, JavaScript, or Python.",
            cta: "Start coding",
            ariaRegion: "EzyBlocks Arcade welcome banner"
        },
        nl: {
            kicker: "EZYCODE \u2022 RETRO ARCADE",
            headline: "Maak je eigen arcadegames",
            subtitle: "Bouw speelbare retrogames met blokken, JavaScript of Python.",
            cta: "Begin met programmeren",
            ariaRegion: "Welkomstbanner van EzyBlocks Arcade"
        },
        ca: {
            kicker: "EZYCODE \u2022 ARCADE RETRO",
            headline: "Crea els teus propis jocs d\u2019arcade",
            subtitle: "Programa jocs retro jugables amb blocs, JavaScript o Python.",
            cta: "Comen\u00e7a a programar",
            ariaRegion: "B\u00e0ner de benvinguda d\u2019EzyBlocks Arcade"
        }
    };

    var getLang = function () {
        var l = "";
        if (window.ezyLang && typeof window.ezyLang.get === "function") {
            l = window.ezyLang.get();
        } else {
            l = document.documentElement.lang || "en";
        }
        l = String(l).toLowerCase();
        if (l.indexOf("ca") === 0) return "ca";
        if (l.indexOf("nl") === 0) return "nl";
        return "en";
    };

    // Original EzyCode 8-bit pixel-art SVG (crispEdges): retro arcade controller + mini pixel screen + stars.
    var PIXEL_ART_SVG =
        '<svg class="ezy-home-hero__svg" viewBox="0 0 220 132" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">' +
            // Neon cyan pixel corner brackets
            '<rect x="4" y="8" width="12" height="4" fill="#00E5FF"/>' +
            '<rect x="4" y="8" width="4" height="12" fill="#00E5FF"/>' +
            '<rect x="204" y="8" width="12" height="4" fill="#00E5FF"/>' +
            '<rect x="212" y="8" width="4" height="12" fill="#00E5FF"/>' +
            '<rect x="4" y="120" width="12" height="4" fill="#00E5FF" opacity="0.65"/>' +
            '<rect x="4" y="112" width="4" height="12" fill="#00E5FF" opacity="0.65"/>' +
            '<rect x="204" y="120" width="12" height="4" fill="#00E5FF" opacity="0.65"/>' +
            '<rect x="212" y="112" width="4" height="12" fill="#00E5FF" opacity="0.65"/>' +

            // Floating pixel stars & sparkles
            '<rect x="28" y="12" width="4" height="12" fill="#FFC93C"/>' +
            '<rect x="24" y="16" width="12" height="4" fill="#FFC93C"/>' +
            '<rect x="184" y="16" width="4" height="12" fill="#00E5FF"/>' +
            '<rect x="180" y="20" width="12" height="4" fill="#00E5FF"/>' +
            '<rect x="16" y="96" width="4" height="4" fill="#00E5FF"/>' +
            '<rect x="196" y="92" width="4" height="4" fill="#FFC93C"/>' +
            '<rect x="64" y="12" width="4" height="4" fill="#00E5FF" opacity="0.8"/>' +
            '<rect x="156" y="10" width="4" height="4" fill="#FFC93C" opacity="0.85"/>' +

            // Controller outer shadow / dark pixel outline
            '<rect x="32" y="28" width="156" height="4" fill="#090C14"/>' +
            '<rect x="24" y="32" width="172" height="72" fill="#090C14"/>' +
            '<rect x="32" y="104" width="156" height="4" fill="#090C14"/>' +

            // Controller EzyCode navy shell
            '<rect x="32" y="32" width="156" height="68" fill="#1F2A44"/>' +
            '<rect x="28" y="36" width="164" height="60" fill="#1F2A44"/>' +
            // Top bezel highlight & bottom bevel
            '<rect x="32" y="32" width="156" height="4" fill="#2F3F66"/>' +
            '<rect x="32" y="96" width="156" height="4" fill="#151D30"/>' +
            // Shoulder button accents (gold)
            '<rect x="44" y="24" width="24" height="4" fill="#FFC93C"/>' +
            '<rect x="152" y="24" width="24" height="4" fill="#FFC93C"/>' +

            // Left D-pad (neon cyan pixel cross)
            '<rect x="48" y="48" width="12" height="36" fill="#0D1322"/>' +
            '<rect x="36" y="60" width="36" height="12" fill="#0D1322"/>' +
            '<rect x="50" y="50" width="8" height="32" fill="#00E5FF"/>' +
            '<rect x="38" y="62" width="32" height="8" fill="#00E5FF"/>' +
            '<rect x="50" y="62" width="8" height="8" fill="#0B8CA3"/>' +

            // Center mini pixel arcade screen
            '<rect x="80" y="40" width="60" height="44" fill="#0B111E"/>' +
            '<rect x="84" y="44" width="52" height="36" fill="#121C30"/>' +
            // Screen inner cyan top glint
            '<rect x="84" y="44" width="52" height="2" fill="#00E5FF" opacity="0.45"/>' +
            // Pixel star/gem hero inside the mini screen (arcade gold)
            '<rect x="108" y="50" width="4" height="4" fill="#FFC93C"/>' +
            '<rect x="104" y="54" width="12" height="4" fill="#FFC93C"/>' +
            '<rect x="100" y="58" width="20" height="4" fill="#FFE699"/>' +
            '<rect x="104" y="62" width="12" height="4" fill="#FFC93C"/>' +
            '<rect x="108" y="66" width="4" height="4" fill="#FFC93C"/>' +
            // Mini pixel platform blocks inside screen
            '<rect x="88" y="72" width="16" height="4" fill="#00E5FF"/>' +
            '<rect x="116" y="72" width="16" height="4" fill="#00E5FF"/>' +
            '<rect x="92" y="52" width="4" height="4" fill="#FFFFFF" opacity="0.7"/>' +

            // Start / Select mini pixel pills under screen
            '<rect x="96" y="88" width="10" height="4" fill="#475569"/>' +
            '<rect x="114" y="88" width="10" height="4" fill="#475569"/>' +

            // Right action buttons: A (arcade gold) & B (neon cyan)
            '<rect x="164" y="48" width="16" height="16" fill="#0D1322"/>' +
            '<rect x="166" y="50" width="12" height="12" fill="#FFC93C"/>' +
            '<rect x="168" y="52" width="4" height="4" fill="#FFF3C4"/>' +

            '<rect x="148" y="66" width="16" height="16" fill="#0D1322"/>' +
            '<rect x="150" y="68" width="12" height="12" fill="#00E5FF"/>' +
            '<rect x="152" y="70" width="4" height="4" fill="#B8F7FF"/>' +

            // Subtle pixel floor dots below controller
            '<rect x="52" y="114" width="116" height="4" fill="#090C14" opacity="0.45"/>' +
        '</svg>';

    var PLAY_ICON_SVG =
        '<svg class="ezy-home-hero__cta-icon" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">' +
            '<rect x="3" y="2" width="2" height="12" fill="currentColor"/>' +
            '<rect x="5" y="3" width="2" height="10" fill="currentColor"/>' +
            '<rect x="7" y="4" width="2" height="8" fill="currentColor"/>' +
            '<rect x="9" y="5" width="2" height="6" fill="currentColor"/>' +
            '<rect x="11" y="6" width="2" height="4" fill="currentColor"/>' +
            '<rect x="13" y="7" width="1" height="2" fill="currentColor"/>' +
        '</svg>';

    var triggerNewProject = function () {
        var newCard = document.querySelector("#homescreen .newprojectcard");
        if (newCard) {
            newCard.click();
            return;
        }
        var accItems = document.querySelectorAll('#homescreen .accessibleMenu [role="button"]');
        for (var i = 0; i < accItems.length; i++) {
            if (accItems[i].querySelector(".add.circle")) {
                accItems[i].click();
                return;
            }
        }
    };

    var applyText = function (hero, lang) {
        var t = COPY[lang] || COPY.en;
        hero.setAttribute("data-lang", lang);
        hero.setAttribute("aria-label", t.ariaRegion);
        var kicker = hero.querySelector(".ezy-home-hero__kicker-text");
        var title = hero.querySelector(".ezy-home-hero__title");
        var sub = hero.querySelector(".ezy-home-hero__subtitle");
        var ctaLabel = hero.querySelector(".ezy-home-hero__cta-label");
        if (kicker) kicker.textContent = t.kicker;
        if (title) title.textContent = t.headline;
        if (sub) sub.textContent = t.subtitle;
        if (ctaLabel) ctaLabel.textContent = t.cta;
    };

    var buildHero = function (lang) {
        var section = document.createElement("section");
        section.id = "ezy-home-hero";
        section.className = "ezy-home-hero";
        section.setAttribute("role", "region");
        section.innerHTML =
            '<div class="ezy-home-hero__inner">' +
                '<div class="ezy-home-hero__copy">' +
                    '<div class="ezy-home-hero__kicker">' +
                        '<span class="ezy-home-hero__kicker-dot" aria-hidden="true"></span>' +
                        '<span class="ezy-home-hero__kicker-text"></span>' +
                    '</div>' +
                    '<h2 class="ezy-home-hero__title"></h2>' +
                    '<p class="ezy-home-hero__subtitle"></p>' +
                    '<div class="ezy-home-hero__actions">' +
                        '<button type="button" class="ezy-home-hero__cta">' +
                            PLAY_ICON_SVG +
                            '<span class="ezy-home-hero__cta-label"></span>' +
                        '</button>' +
                    '</div>' +
                '</div>' +
                '<div class="ezy-home-hero__art">' + PIXEL_ART_SVG + '</div>' +
            '</div>';

        var btn = section.querySelector(".ezy-home-hero__cta");
        if (btn) {
            btn.addEventListener("click", function (ev) {
                ev.preventDefault();
                triggerNewProject();
            });
        }
        applyText(section, lang);
        return section;
    };

    var ensureHero = function () {
        var mainTab = document.querySelector('#homescreen .tabsegment[role="main"]');
        if (!mainTab) return;
        var myStuff = mainTab.querySelector(".mystuff-segment");
        if (!myStuff) return;

        var lang = getLang();
        var existing = mainTab.querySelector("#ezy-home-hero");
        if (existing) {
            if (existing.getAttribute("data-lang") !== lang) {
                applyText(existing, lang);
            }
            if (!mainTab.classList.contains("ezy-has-hero")) {
                mainTab.classList.add("ezy-has-hero");
            }
            return;
        }

        mainTab.classList.add("ezy-has-hero");
        mainTab.insertBefore(buildHero(lang), myStuff);
    };

    var scheduled = false;
    var scheduleEnsure = function () {
        if (scheduled) return;
        scheduled = true;
        var run = function () {
            scheduled = false;
            ensureHero();
        };
        if (typeof window.requestAnimationFrame === "function") {
            window.requestAnimationFrame(run);
        } else {
            setTimeout(run, 16);
        }
    };

    var start = function () {
        ensureHero();
        if (typeof MutationObserver === "function" && document.body) {
            new MutationObserver(scheduleEnsure).observe(document.body, {
                childList: true,
                subtree: true
            });
        }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
        start();
    }
})();
