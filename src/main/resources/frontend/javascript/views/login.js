// Login-siden for medarbejdere (/login). Erstatter Spring Securitys indbyggede login-side.
// Kræver css/theme.css, css/components/form.css og css/pages/login.css.
// Teksterne står i content/login-content.js.
//
// Formularen sendes som en helt almindelig POST til /login (ikke fetch), så Spring Security
// selv tjekker brugernavn/adgangskode og sender videre:
//   rigtigt login -> /dashboard/oversigt (successHandler i SecurityConfig)
//   forkert login -> /login?error
//   logget ud     -> /login?logout

import { LOGIN_INTRO, LOGIN_FORM, LOGIN_MESSAGES } from "../content/login-content.js";

// Besked over formularen ud fra ?error / ?logout i adressen
function statusFromUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.has("error")) return { text: LOGIN_MESSAGES.error, state: "error" };
    if (params.has("logout")) return { text: LOGIN_MESSAGES.loggedOut, state: "success" };
    return null;
}

export function renderLogin(root) {
    const status = statusFromUrl();
    const statusHtml = status
        ? `<p class="form-status" data-state="${status.state}" role="alert">${status.text}</p>`
        : "";

    // Kun selve login-kortet, centreret på siden
    root.innerHTML = `
    <div class="login">
        <div class="login__card">
            <h1>${LOGIN_INTRO.title}</h1>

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
    </div>`;
}
