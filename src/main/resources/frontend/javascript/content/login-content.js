// Tekster til login-siden for medarbejdere (/login).

export const LOGIN_INTRO = {
    title: "Log ind",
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
