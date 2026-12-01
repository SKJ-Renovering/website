// Fælles header og footer til alle offentlige sider (forside, kontakt osv.).
// Kræver css/theme.css og css/frontpage.css.
//
// Brug i et view:
//   import { siteHeader, siteFooter } from "../components/layout.js";
//   root.innerHTML = [siteHeader(), ...dine sektioner..., siteFooter()].join("\n");
//
// Links med data-link håndteres af routeren (skifter side uden at genindlæse).
// Menupunkterne står i NAV_LINKS i content/site-content.js.

import { COMPANY, LOGO_LIGHT, NAV_LINKS, HEADER, FOOTER } from "../content/site-content.js";

export function siteHeader() {
    const current = window.location.pathname;
    const links = NAV_LINKS.map((l) => {
        const active = l.href === current ? ` aria-current="page"` : "";
        return `<a href="${l.href}" data-link${active}>${l.label}</a>`;
    }).join("");
    return `
    <header class="fp-header">
        <div class="container fp-header__inner">
            <a class="fp-logo" href="/" data-link><img src="${LOGO_LIGHT}" alt="${COMPANY.name}" width="205" height="68"></a>
            <nav class="fp-nav" aria-label="Hovedmenu">
                ${links}
                <button type="button" class="btn btn--small" data-open-request-form>${HEADER.buttonLabel}</button>
            </nav>
        </div>
    </header>`;
}

export function siteFooter() {
    const footerLinks = NAV_LINKS.map((l) => `<a href="${l.href}" data-link>${l.label}</a>`).join("");
    return `
    <footer class="fp-footer">
        <div class="container">
            <div>                <p>${FOOTER.text}</p>
            </div>
            <address>${COMPANY.street}<br>${COMPANY.city}<br>CVR ${COMPANY.cvr}</address>
            <address>${COMPANY.phone}<br>${COMPANY.email}<br>${COMPANY.hours}</address>
        </div>
        <div class="container fp-footer__bottom">
            <span>© ${new Date().getFullYear()} ${COMPANY.name}</span>
            <nav class="fp-footer__nav" aria-label="Footermenu">${footerLinks}</nav>
        </div>
    </footer>`;
}
