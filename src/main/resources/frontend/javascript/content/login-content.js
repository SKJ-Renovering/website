// Tekster til login-siden for medarbejdere (/login).
// Firmanavn og logo står i site-content.js.

export const LOGIN_INTRO = {
    eyebrow: "Kun for medarbejdere",
    title: "Log ind",
    lead: "Log ind for at se nye forespørgsler, oversigten og arkivet.",
};

// Det mosgrønne panel til venstre
export const LOGIN_PANEL = {
    title: "Indbakken for SKJ Renovering",
    text: "Her samles alle tilbudsforespørgsler fra hjemmesiden, så ingen kunder bliver glemt.",
};

export const LOGIN_FORM = {
    usernameLabel: "Brugernavn",
    passwordLabel: "Adgangskode",
    buttonLabel: "Log ind",
    backLabel: "Tilbage til forsiden",
};

// Beskeder over formularen. Vises ud fra ?error / ?logout i adressen.
export const LOGIN_MESSAGES = {
    error: "Forkert brugernavn eller adgangskode. Prøv igen.",
    loggedOut: "Du er nu logget ud.",
};
