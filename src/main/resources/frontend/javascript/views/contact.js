// "Kontakt"-siden: kontaktoplysninger (ring/skriv + praktisk info) og tilbud nedenunder.
// Kræver css/theme.css, css/frontpage.css og css/contact.css.

import { COMPANY } from "../content/site-content.js";
import { CONTACT_INTRO, CONTACT } from "../content/contact-content.js";
import { siteHeader, siteFooter } from "../components/layout.js";
import { requestFormMarkup, initRequestForm } from "../components/request-form.js";

function intro() {
    return `
    <section class="container ct-intro">
        <div class="eyebrow">${CONTACT_INTRO.eyebrow}</div>
        <h1>${CONTACT_INTRO.title}</h1>
        <p class="ct-intro__lead">${CONTACT_INTRO.lead}</p>
    </section>`;
}

// Én linje med lille label og værdien nedenunder
function row(label, value) {
    return `<div><dt>${label}</dt><dd>${value}</dd></div>`;
}

function contactInfo() {
    const { reach, practical } = CONTACT;
    const address = `${COMPANY.street}, ${COMPANY.city}`;
    const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    return `
    <section class="container ct-info" id="kontakt">
        <div class="ct-card">
            <h2>${reach.title}</h2>
            <dl class="ct-card__list">
                ${row(reach.phoneLabel, `<a href="${COMPANY.phoneHref}">${COMPANY.phone}</a>`)}
                ${row(reach.emailLabel, `<a href="mailto:${COMPANY.email}">${COMPANY.email}</a>`)}
                ${row(reach.hoursLabel, COMPANY.hours)}
            </dl>
        </div>
        <div class="ct-card">
            <h2>${practical.title}</h2>
            <dl class="ct-card__list">
                ${row(practical.addressLabel, `${address}<br><a class="ct-card__small-link" href="${mapHref}" target="_blank" rel="noopener">${practical.mapLabel}</a>`)}
                ${row(practical.cvrLabel, COMPANY.cvr)}
                ${row(practical.areasLabel, COMPANY.areas)}
            </dl>
        </div>
    </section>`;
}

function offer() {
    const { offer } = CONTACT;
    return `
    <section class="ct-offer">
        <div class="container ct-offer__inner">
            <div>
                <h2>${offer.title}</h2>
                <p>${offer.text}</p>
                <button type="button" class="btn" data-open-request-form>${offer.buttonLabel}</button>
            </div>
            <ul class="ct-offer__points">
                ${offer.points.map((p) => `<li>${p}</li>`).join("")}
            </ul>
        </div>
    </section>`;
}

export function renderContact(root) {
    root.innerHTML = [
        siteHeader(),
        intro(),
        contactInfo(),
        offer(),
        siteFooter(),
        requestFormMarkup(),
    ].join("\n");
    initRequestForm(root);
}
