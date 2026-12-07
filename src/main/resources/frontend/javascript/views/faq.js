// "FAQ"-siden: spørgsmål og svar i grupper, der kan foldes ud.
// Kræver css/layout.css og css/pages/faq.css.
// Bruger <details>/<summary>, så fold-ud virker uden ekstra JavaScript.

import { FAQ_INTRO, FAQ_GROUPS, FAQ_CTA } from "../content/faq-content.js";
import { siteHeader, siteFooter } from "../components/layout.js";
import { requestFormMarkup, initRequestForm } from "../components/request-form.js";

function intro() {
    return `
    <section class="container page-intro">
        <div class="eyebrow">${FAQ_INTRO.eyebrow}</div>
        <h1>${FAQ_INTRO.title}</h1>
        <p class="page-intro__lead">${FAQ_INTRO.lead}</p>
    </section>`;
}

function item({ q, a }) {
    return `
    <details class="faq-item">
        <summary>${q}</summary>
        <p>${a}</p>
    </details>`;
}

function groups() {
    return `
    <section class="container faq-list">
        ${FAQ_GROUPS.map((g) => `
        <div class="faq-group">
            <h2>${g.title}</h2>
            ${g.items.map(item).join("")}
        </div>`).join("")}
    </section>`;
}

function cta() {
    return `
    <section class="cta-band">
        <div class="container cta-band__inner">
            <div>
                <h2>${FAQ_CTA.title}</h2>
                <p class="cta-band__text">${FAQ_CTA.text}</p>
            </div>
            <a class="btn" href="${FAQ_CTA.buttonHref}" data-link>${FAQ_CTA.buttonLabel}</a>
        </div>
    </section>`;
}

export function renderFaq(root) {
    root.innerHTML = [
        siteHeader(),
        intro(),
        groups(),
        cta(),
        siteFooter(),
        requestFormMarkup(),
    ].join("\n");
    initRequestForm(root);
}
