// Login-siden for medarbejdere (/login). Erstatter Spring Securitys indbyggede login-side.
// Kræver css/theme.css, css/components/form.css og css/pages/login.css.
// Teksterne står i content/login-content.js.
//
// Formularen sendes som en helt almindelig POST til /login (ikke fetch), så Spring Security
// selv tjekker brugernavn/adgangskode og sender videre:
//   rigtigt login -> /dashboard (successHandler i SecurityConfig)
//   forkert login -> /login?error
//   logget ud     -> /login?logout

import { COMPANY, LOGO_LIGHT } from "../content/site-content.js";
import { LOGIN_INTRO, LOGIN_PANEL, LOGIN_FORM, LOGIN_MESSAGES } from "../content/login-content.js";
import { ICONS } from "../components/icons.js";

// Besked over formularen ud fra ?error / ?logout i adressen
function statusFromUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.has("error")) return { text: LOGIN_MESSAGES.error, state: "error" };
    if (params.has("logout")) return { text: LOGIN_MESSAGES.loggedOut, state: "success" };
    return null;
}

function panel() {
    return `
    <aside class="login__panel">
        <a class="login__logo" href="/" data-link><img src="${LOGO_LIGHT}" alt="${COMPANY.name}" width="205" height="68"></a>
        <div class="login__panel-text">
            <h2>${LOGIN_PANEL.title}</h2>
            <p>${LOGIN_PANEL.text}</p>
        </div>
        <p class="login__panel-footer">© ${new Date().getFullYear()} ${COMPANY.name}</p>
    </aside>`;
}

function loginForm() {
    const status = statusFromUrl();
    const statusHtml = status
        ? `<p class="form-status" data-state="${status.state}" role="alert">${status.text}</p>`
        : "";
    return `
    <section class="login__main">
        <div class="login__card">
            <div class="eyebrow login__eyebrow">${ICONS.lock()} ${LOGIN_INTRO.eyebrow}</div>
            <h1>${LOGIN_INTRO.title}</h1>
            <p class="login__lead">${LOGIN_INTRO.lead}</p>

            ${statusHtml}

            <form class="form login__form" method="post" action="/login">
                <label>
                    ${LOGIN_FORM.usernameLabel}
                    <input type="text" name="username" autocomplete="username" required autofocus>
                </label>
                <label>
                    ${LOGIN_FORM.passwordLabel}
                    <input type="password" name="password" autocomplete="current-password" required>
                </label>
                <button type="submit" class="btn login__submit">${LOGIN_FORM.buttonLabel}</button>
            </form>

            <a class="link-underline login__back" href="/" data-link>← ${LOGIN_FORM.backLabel}</a>
        </div>
    </section>`;
}

export function renderLogin(root) {
    root.innerHTML = `<div class="login">${panel()}${loginForm()}</div>`;
}
