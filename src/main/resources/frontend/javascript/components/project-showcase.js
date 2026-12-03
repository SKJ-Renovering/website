// Slideshow af projekter: ét projekt i midten, forrige og næste projekt ses svagt i siderne.
// Kræver css/projects.css.
//
// Brug:
//   import { showcaseMarkup, initShowcase } from "../components/project-showcase.js";
//   html += showcaseMarkup(PROJECT_LIST, { label: "Tidligere projekter", summaryMax: 180 });
//   ... root.innerHTML = html;
//   const showcase = initShowcase(root, PROJECT_LIST, { summaryMax: 180, onOpen: (index) => ... });
//
// - Skifter kun, når brugeren beder om det (ingen automatisk afspilning her;
//   billed-slideshowet i detaljevisningen kører stadig af sig selv).
// - Store pile ved midterbilledet og stregerne skifter projekt. Piletaster og swipe virker også.
// - Hele rækken glider roligt ét skridt (DURATION_MS). Klik, mens den glider, ignoreres,
//   så hurtige klik ikke hober sig op.
// - Klik på midterbilledet kalder onOpen(index). Klik på et naboprojekt flytter det ind i midten.

const DURATION_MS = 1200; // varighed af ét skift. Bruges også af CSS'en (--pj-speed).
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
            <div class="pj-controls">${dots}
            </div>
            <div class="pj-caption__text" aria-live="polite">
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
    const captionText = el.querySelector(".pj-caption__text");
    const eyebrow = el.querySelector(".pj-caption__eyebrow");
    const title = el.querySelector(".pj-caption__title");
    const summary = el.querySelector(".pj-caption__summary");
    const summaries = projects.map((p) => clip(p.summary, summaryMax, true));

    let current = 0;
    let busy = false;

    // Hastigheden styres herfra, så CSS og låsen altid passer sammen.
    el.style.setProperty("--pj-speed", `${DURATION_MS}ms`);

    if (n < 2) {
        el.classList.add("is-single");
        el.querySelector(".pj-arrows").remove();
        dots.forEach((d) => d.remove());
    }

    // Placering af hvert projekt i forhold til det aktive: 0 = midten, -1/1 = naboer, -2/2 = skjult ude i siden.
    const offset = (i) => {
        let d = (i - current + n) % n;
        if (d > n / 2) d -= n;
        if (n === 2 && d === -1) d = 1; // med to projekter står det andet altid til højre
        return Math.max(-2, Math.min(2, d));
    };

    const placeSlides = () => {
        const next = slides.map((slide, i) => {
            const old = Number(slide.dataset.pos);
            let d = offset(i);
            // Et projekt, der forlader en side, skal blive på den side (ikke glide på tværs bag midten).
            if (Math.abs(d) === 2 && old && Math.sign(old) !== Math.sign(d)) d = 2 * Math.sign(old);
            return { slide, old, d };
        });

        // Et projekt, der skal ind fra den modsatte side, flyttes først usynligt derover.
        const jumps = next.filter(({ old, d }) => Math.abs(d) === 1 && Math.abs(old) === 2 && Math.sign(old) !== Math.sign(d));
        if (jumps.length) {
            jumps.forEach(({ slide, d }) => {
                slide.classList.add("pj-no-anim");
                slide.dataset.pos = String(2 * Math.sign(d));
            });
            void stage.offsetWidth; // få browseren til at tegne den nye startplacering
            jumps.forEach(({ slide }) => slide.classList.remove("pj-no-anim"));
        }

        next.forEach(({ slide, d }) => {
            slide.dataset.pos = String(d);
            const p = projects[Number(slide.dataset.index)];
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
        dots.forEach((dot, i) => {
            dot.classList.toggle("is-active", i === current);
            dot.setAttribute("aria-current", i === current ? "true" : "false");
        });
    };

    const writeCaption = () => {
        const p = projects[current];
        eyebrow.textContent = `${pad(current + 1)} / ${pad(n)} · ${p.category}`;
        title.textContent = p.title;
        summary.textContent = summaries[current];
    };

    const go = (i) => {
        const target = (i + n) % n;
        if (busy || target === current || n < 2) return; // et skift kører allerede: ignorér klikket
        busy = true;
        current = target;
        placeSlides();
        // Teksten toner ud, skiftes midt i animationen og toner ind igen.
        captionText.classList.add("is-hidden");
        setTimeout(() => {
            if (!el.isConnected) return; // siden er skiftet væk
            writeCaption();
            captionText.classList.remove("is-hidden");
        }, DURATION_MS / 2);
        setTimeout(() => { busy = false; }, DURATION_MS);
    };

    // Swipe: skift, hvis fingeren/musen er flyttet langt nok vandret.
    let downX = null;
    let swipedAt = 0;

    el.addEventListener("click", (e) => {
        if (performance.now() - swipedAt < 400) return; // klikket var slutningen på et swipe
        if (e.target.closest(".pj-arrow--prev")) return go(current - 1);
        if (e.target.closest(".pj-arrow--next")) return go(current + 1);
        const dot = e.target.closest(".pj-dot");
        if (dot) return go(Number(dot.dataset.index));
        const slide = e.target.closest(".pj-slide");
        if (!slide) return;
        const i = Number(slide.dataset.index);
        if (i === current) {
            if (!busy) onOpen(current);
        } else {
            go(i);
        }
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

    // Forudindlæs de andre forsidebilleder, så skiftet ikke hakker.
    projects.slice(1).forEach((p) => { new Image().src = p.images[0].src; });

    placeSlides();
    // Tving browseren til at placere alt først; derefter slås animationen til,
    // så projekterne ikke "flyver ind" ved første visning.
    void el.offsetWidth;
    el.classList.add("is-ready");

    return {
        get current() { return current; },
        goTo: (i) => go(i),
        focusActive: () => slides[current].focus(),
    };
}
