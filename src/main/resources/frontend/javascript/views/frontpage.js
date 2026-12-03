// Forsiden (forside-view) for SKJ renovering.
// Kræver css/theme.css og css/frontpage.css.
//
// Header og footer kommer fra components/layout.js (fælles for alle sider).
// Her ligger kun layoutet. Tekster og billeder står i
//
// content/frontpage-content.js, og slideshowet i components/slider.js.
//
// Brug:
//   import { renderFrontpage } from "./views/frontpage.js";
//   renderFrontpage(document.getElementById("app"));

import {
    COMPANY,
    CTA,
    FLOW_STEPS,
    FOOTER,
    HEADER,
    HERO,
    HERO_SLIDES,
    LOGO_LIGHT,
    NAV_LINKS,
    PROCESS,
    PROJECTS,
    STATEMENT,
    SUSTAIN,
    WOOD_SLIDES,
} from "../content/frontpage-content.js";
import {initSliders, sliderMarkup} from "../components/slider.js";
import {initRequestForm, requestFormMarkup} from "../components/request-form.js";
import { siteHeader, siteFooter } from "../components/layout.js";
    HERO, HERO_SLIDES, STATEMENT, FLOW_STEPS, WOOD_SLIDES, SUSTAIN, PROJECTS, PROCESS, CTA,
} from "../content/frontpage-content.js";

function hero() {
    return `
    <section class="fp-hero">
        <div class="fp-hero__text">
            <div class="eyebrow">${HERO.eyebrow}</div>
            <h1>${HERO.title}</h1>
            <p class="fp-hero__lead">${HERO.lead}</p>
            <div class="fp-hero__actions">
                <button type="button" class="btn" data-open-request-form>${HERO.buttonLabel}</button>
                <a class="link-underline" href="#materialer">${HERO.linkLabel}</a>
            </div>
        </div>
        ${sliderMarkup(HERO_SLIDES, { className: "fp-hero__photo", label: HERO.sliderLabel })}
    </section>`;
}

function statement() {
    return `
    <section class="container fp-statement">
        <div class="eyebrow">${STATEMENT.eyebrow}</div>
        <h2>${STATEMENT.title}</h2>
    </section>`;
}

function flow() {
    const items = FLOW_STEPS.map((s) => `
            <div class="fp-flow__item">
                <div class="fp-flow__step">${s.step}</div>
                <h3>${s.title}</h3>
                <p>${s.text}</p>
            </div>`).join("");
    return `
    <section class="container fp-flow">
        <div class="fp-flow__grid">${items}
        </div>
    </section>`;
}

function sustainability() {
    const stats = SUSTAIN.stats.map((s) => `
                    <div>
                        <div class="fp-stat__value">${s.value}</div>
                        <p class="fp-stat__label">${s.label}</p>
                    </div>`).join("");
    return `
    <section class="fp-sustain" id="materialer">
        <div class="container fp-sustain__grid">
            ${sliderMarkup(WOOD_SLIDES, { className: "fp-sustain__photo", label: SUSTAIN.sliderLabel })}
            <div>
                <div class="eyebrow">${SUSTAIN.eyebrow}</div>
                <h2>${SUSTAIN.title}</h2>
                <div class="fp-stats">${stats}
                </div>
                <a class="fp-sustain__more" href="#materialer">${SUSTAIN.moreLabel}</a>
            </div>
        </div>
    </section>`;
}

function projects() {
    const photos = PROJECTS.items.map((p) => `
            <figure class="fp-photo">
                <img src="${p.src}" alt="${p.alt}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async">
                <figcaption>${p.caption}</figcaption>
            </figure>`).join("");
    return `
    <section class="container fp-projects" id="projekter">
        <div class="fp-projects__head">
            <div>
                <h2>${PROJECTS.title}</h2>
                <p class="fp-projects__intro">${PROJECTS.intro}</p>
            </div>
            <a class="link-underline" href="#projekter">${PROJECTS.linkLabel}</a>
        </div>
        <div class="fp-projects__grid">${photos}
        </div>
    </section>`;
}

function process() {
    const steps = PROCESS.steps.map((s, i) => `
                <div>
                    <div class="fp-process__num">${i + 1}</div>
                    <h3>${s.title}</h3>
                    <p>${s.text}</p>
                </div>`).join("");
    return `
    <section class="fp-process" id="proces">
        <div class="container">
            <h2>${PROCESS.title}</h2>
            <div class="fp-process__grid">${steps}
            </div>
        </div>
    </section>`;
}

function cta() {
    return `
    <section class="fp-cta" id="kontakt">
        <div class="container">
            <div>
                <h2>${CTA.title}</h2>
                <p class="fp-cta__text">${CTA.text}</p>
            </div>
            <button type="button" class="btn" data-open-request-form>${CTA.buttonLabel}</button>
        </div>
    </section>`;
}

export function renderFrontpage(root) {
    root.innerHTML = [
        siteHeader(),
        hero(),
        statement(),
        flow(),
        sustainability(),
        projects(),
        process(),
        cta(),
        siteFooter(),
        requestFormMarkup(),
    ].join("\n");
    initSliders(root);
    initRequestForm(root);
}
