// Slideshow af projekter: ét projekt i midten, forrige og næste projekt ses svagt i siderne.
// Kræver css/projects.css.
//
// Brug:
//   import { showcaseMarkup, initShowcase } from "../components/project-showcase.js";
//   html += showcaseMarkup(PROJECT_LIST, { label: "Tidligere projekter", summaryMax: 180 });
//   ... root.innerHTML = html;
//   const showcase = initShowcase(root, PROJECT_LIST, { summaryMax: 180, onOpen: (index) => ... });
//
// - Store pile ved midterbilledet, streger og pause-knap skifter projekt (samme udtryk som slider.js).
// - Skifter automatisk, men holder pause, når musen er over billederne, når fokus er i slideshowet,
//   når fanen er skjult, og når detaljevisningen er åben (showcase.pause(true)).
// - Klik på midterbilledet kalder onOpen(index). Klik på et naboprojekt flytter det ind i midten.
// - Piletaster og swipe virker også. Timeren ryddes op, når siden forlades.

const INTERVAL_MS = 7000;
const SWIPE_PX = 50;

const ARROW_LEFT = `<svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 4L7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>`;
const ARROW_RIGHT = `<svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>`;

const pad = (n) => String(n).padStart(2, "0");

// Klipper for lang tekst ved et helt ord og sætter "…" på, så teksten aldrig fylder mere end planlagt.
function clip(text, max, warn = false) {
    if (!max || text.length <= max) return text;
    if (warn) console.warn(`Projekt-teksten er over ${max} tegn og bliver klippet: "${text}"`);
    const cut = text.slice(0, max - 1);
    return cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : cut.length).replace(/[\s,.;:–-]+$/, "") + "…";
}

export function showcaseMarkup(projects, { label = "Projekter", summaryMax = 0 } = {}) {
    const slides = projects.map((p, i) => {
        const img = p.images[0];
        return `
                <button type="button" class="pj-slide" data-index="${i}" tabindex="-1">
                    <img src="${img.src}" alt="" draggable="false" width="${img.width}" height="${img.height}" decoding="async"${i > 2 ? ` loading="lazy"` : ""}>
                    <span class="pj-slide__open" aria-hidden="true">Se projektet →</span>
                </button>`;
    }).join("");
    const dots = projects.map((p, i) => `
                <button type="button" class="pj-dot" data-index="${i}" aria-label="Vis projekt ${i + 1} af ${projects.length}: ${p.title}"><span></span></button>`).join("");
    const first = projects[0];
    return `
    <section class="pj-showcase" data-showcase aria-roledescription="karrusel" aria-label="${label}">
        <div class="pj-stage">${slides}
            <div class="pj-arrows">
                <button type="button" class="pj-arrow pj-arrow--prev" aria-label="Forrige projekt">${ARROW_LEFT}</button>
                <button type="button" class="pj-arrow pj-arrow--next" aria-label="Næste projekt">${ARROW_RIGHT}</button>
            </div>
        </div>
        <div class="container pj-caption">
            <div class="pj-controls">
                <button type="button" class="pj-toggle" aria-label="Sæt slideshow på pause" aria-pressed="false"><span class="pj-toggle__icon"></span></button>${dots}
            </div>
            <div class="pj-caption__text" aria-live="off">
                <div class="pj-caption__eyebrow">${pad(1)} / ${pad(projects.length)} · ${first.category}</div>
                <h2 class="pj-caption__title">${first.title}</h2>
                <p class="pj-caption__summary">${clip(first.summary, summaryMax)}</p>
            </div>
        </div>
    </section>`;
}

export function initShowcase(root, projects, { onOpen = () => {}, summaryMax = 0 } = {}) {
    const el = root.querySelector("[data-showcase]");
    if (!el) return null;

    const n = projects.length;
    const stage = el.querySelector(".pj-stage");
    const slides = [...el.querySelectorAll(".pj-slide")];
    const dots = [...el.querySelectorAll(".pj-dot")];
    const toggle = el.querySelector(".pj-toggle");
    const captionText = el.querySelector(".pj-caption__text");
    const eyebrow = el.querySelector(".pj-caption__eyebrow");
    const title = el.querySelector(".pj-caption__title");
    const summary = el.querySelector(".pj-caption__summary");

    const summaries = projects.map((p) => clip(p.summary, summaryMax, true));
    let current = 0;
    let playing = n > 1;
    let held = { hover: false, focus: false, external: false };
    let timer = null;

    if (n < 2) {
        el.classList.add("is-single");
        el.querySelector(".pj-arrows").remove();
        toggle.remove();
        dots.forEach((d) => d.remove());
    }

    // Placering af hvert projekt i forhold til det aktive: 0 = midten, -1/1 = naboer, -2/2 = skjult ude i siden.
    const offset = (i) => {
        let d = (i - current + n) % n;
        if (d > n / 2) d -= n;
        if (n === 2 && d === -1) d = 1; // med to projekter står det andet altid til højre
        return Math.max(-2, Math.min(2, d));
    };

    const render = () => {
        slides.forEach((slide, i) => {
            const d = offset(i);
            slide.dataset.pos = String(d);
            const p = projects[i];
            if (d === 0) {
                slide.tabIndex = 0;
                slide.removeAttribute("aria-hidden");
                slide.setAttribute("aria-label", `Åbn projektet: ${p.title}`);
            } else if (Math.abs(d) === 1) {
                slide.tabIndex = -1; // pilene gør det samme og er nemmere at ramme med tastaturet
                slide.removeAttribute("aria-hidden");
                slide.setAttribute("aria-label", `${d < 0 ? "Forrige" : "Næste"} projekt: ${p.title}`);
            } else {
                slide.tabIndex = -1;
                slide.setAttribute("aria-hidden", "true");
                slide.removeAttribute("aria-label");
            }
        });
        dots.forEach((d, i) => {
            d.classList.toggle("is-active", i === current);
            d.setAttribute("aria-current", i === current ? "true" : "false");
        });
        const p = projects[current];
        eyebrow.textContent = `${pad(current + 1)} / ${pad(n)} · ${p.category}`;
        title.textContent = p.title;
        summary.textContent = summaries[current];
        // Genstart tekst-animationen
        captionText.classList.remove("is-entering");
        void captionText.offsetWidth;
        captionText.classList.add("is-entering");
    };

    const stop = () => {
        clearInterval(timer);
        timer = null;
    };

    const start = () => {
        stop();
        if (!playing || held.hover || held.focus || held.external || n < 2) return;
        timer = setInterval(() => {
            if (!el.isConnected) return stop(); // siden er skiftet væk: ryd op
            if (!document.hidden) show(current + 1);
        }, INTERVAL_MS);
    };

    const show = (i) => {
        current = (i + n) % n;
        render();
    };

    // Brugerens egne skift genstarter nedtællingen, så slideshowet ikke skifter lige efter et klik.
    const go = (i) => {
        show(i);
        start();
    };

    const setPlaying = (value) => {
        playing = value;
        el.classList.toggle("is-paused", !playing);
        toggle?.setAttribute("aria-pressed", String(!playing));
        toggle?.setAttribute("aria-label", playing ? "Sæt slideshow på pause" : "Afspil slideshow");
        captionText.setAttribute("aria-live", playing ? "off" : "polite");
        start();
    };

    const hold = (key, value) => {
        held[key] = value;
        start();
    };

    // Swipe: følg fingeren/musen og skift, hvis den er flyttet langt nok vandret.
    let downX = null;
    let swipedAt = 0;

    el.addEventListener("click", (e) => {
        if (performance.now() - swipedAt < 400) return; // klikket var slutningen på et swipe
        if (e.target.closest(".pj-toggle")) return setPlaying(!playing);
        if (e.target.closest(".pj-arrow--prev")) return go(current - 1);
        if (e.target.closest(".pj-arrow--next")) return go(current + 1);
        const dot = e.target.closest(".pj-dot");
        if (dot) return go(Number(dot.dataset.index));
        const slide = e.target.closest(".pj-slide");
        if (!slide) return;
        const i = Number(slide.dataset.index);
        if (i === current) onOpen(current);
        else go(i);
    });

    el.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(current - 1);
        } else if (e.key === "ArrowRight") {
            e.preventDefault();
            go(current + 1);
        }
    });

    stage.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".pj-arrow")) return;
        downX = e.clientX;
    });
    stage.addEventListener("pointerup", (e) => {
        if (downX === null) return;
        const dx = e.clientX - downX;
        downX = null;
        if (Math.abs(dx) > SWIPE_PX && n > 1) {
            swipedAt = performance.now();
            go(dx < 0 ? current + 1 : current - 1);
        }
    });
    stage.addEventListener("pointercancel", () => { downX = null; });

    stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hold("hover", true); });
    stage.addEventListener("pointerleave", () => hold("hover", false));
    // Kun tastatur-fokus (:focus-visible) holder pause; et museklik på en pil skal ikke stoppe slideshowet.
    el.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible") && !e.target.closest(".pj-toggle")) hold("focus", true); });
    el.addEventListener("focusout", (e) => { if (!el.contains(e.relatedTarget)) hold("focus", false); });

    // Forudindlæs de andre forsidebilleder, så skiftet ikke hakker.
    projects.slice(1).forEach((p) => { new Image().src = p.images[0].src; });

    render();
    // Først nu får slides deres animation, så de ikke "flyver ind" ved første visning.
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("is-ready")));
    setPlaying(playing);

    return {
        get current() { return current; },
        goTo: (i) => go(i),
        // Sæt slideshowet på pause udefra, fx mens detaljevisningen er åben.
        pause: (value) => hold("external", value),
        focusActive: () => slides[current].focus(),
    };
}
