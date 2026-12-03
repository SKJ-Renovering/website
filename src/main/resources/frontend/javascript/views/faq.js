// "FAQ"-siden: spørgsmål og svar i grupper, der kan foldes ud.
// Kræver css/theme.css, css/frontpage.css og css/faq.css.
// Bruger <details>/<summary>, så fold-ud virker uden ekstra JavaScript.

import { FAQ_INTRO, FAQ_GROUPS, FAQ_CTA } from "../content/faq-content.js";
import { siteHeader, siteFooter } from "../components/layout.js";
import { requestFormMarkup, initRequestForm } from "../components/request-form.js";

function intro() {
    return `
    <section class="container faq-intro">
        <div class="eyebrow">${FAQ_INTRO.eyebrow}</div>
        <h1>${FAQ_INTRO.title}</h1>
        <p class="faq-intro__lead">${FAQ_INTRO.lead}</p>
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
    <section class="faq-cta">
        <div class="container faq-cta__inner">
            <div>
                <h2>${FAQ_CTA.title}</h2>
                <p>${FAQ_CTA.text}</p>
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
