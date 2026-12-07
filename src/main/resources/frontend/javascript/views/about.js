// "Om os"-siden: intro, billede med historie, værdier og kontakt-opfordring.
// Kræver css/layout.css og css/pages/about.css.

import { ABOUT_INTRO, ABOUT_STORY, ABOUT_VALUES, ABOUT_CTA } from "../content/about-content.js";
import { siteHeader, siteFooter } from "../components/layout.js";
import { requestFormMarkup, initRequestForm } from "../components/request-form.js";

function intro() {
    return `
    <section class="container page-intro">
        <div class="eyebrow">${ABOUT_INTRO.eyebrow}</div>
        <h1>${ABOUT_INTRO.title}</h1>
        <p class="page-intro__lead">${ABOUT_INTRO.lead}</p>
    </section>`;
}

function story() {
    return `
    <section class="container about-story">
        <figure class="about-story__photo">
            <img src="${ABOUT_STORY.image}" alt="${ABOUT_STORY.imageAlt}">
        </figure>
        <div class="about-story__text">
            <h2>${ABOUT_STORY.title}</h2>
            ${ABOUT_STORY.paragraphs.map((p) => `<p>${p}</p>`).join("")}
        </div>
    </section>`;
}

function values() {
    return `
    <section class="container about-values">
        ${ABOUT_VALUES.map((v) => `
        <div class="about-value">
            <h3>${v.title}</h3>
            <p>${v.text}</p>
        </div>`).join("")}
    </section>`;
}

function cta() {
    return `
    <section class="cta-band">
        <div class="container cta-band__inner">
            <div>
                <h2>${ABOUT_CTA.title}</h2>
                <p class="cta-band__text">${ABOUT_CTA.text}</p>
            </div>
            <a class="btn" href="${ABOUT_CTA.buttonHref}" data-link>${ABOUT_CTA.buttonLabel}</a>
        </div>
    </section>`;
}

export function renderAbout(root) {
    root.innerHTML = [
        siteHeader(),
        intro(),
        story(),
        values(),
        cta(),
        siteFooter(),
        requestFormMarkup(),
    ].join("\n");
    initRequestForm(root);
}
