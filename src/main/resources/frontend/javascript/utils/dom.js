// Små fælles DOM-hjælpere til pop-ups, tabeller og statusbeskeder.

// Lukker en <dialog> ved klik på knapperne i closeSelector og ved klik på den mørke baggrund.
// canClose kan blokere lukning (fx mens der gemmes) - så blokeres Esc også.
export function setupDialogClose(dialog, { closeSelector = null, canClose = () => true } = {}) {
    const close = () => {
        if (canClose()) dialog.close();
    };

    if (closeSelector) {
        dialog.querySelectorAll(closeSelector).forEach((button) => button.addEventListener("click", close));
    }

    // Klik på den mørke baggrund uden for pop-uppen. Både tryk og slip skal ske på baggrunden:
    // trykker man inde i pop-uppen (fx for at markere tekst) og slipper udenfor, lukker den ikke.
    let pressedOnBackdrop = false;
    dialog.addEventListener("pointerdown", (event) => {
        pressedOnBackdrop = event.target === dialog;
    });
    dialog.addEventListener("click", (event) => {
        const releasedOnBackdrop = event.target === dialog;
        if (pressedOnBackdrop && releasedOnBackdrop) close();
        pressedOnBackdrop = false;
    });

    // Esc
    dialog.addEventListener("cancel", (event) => {
        if (!canClose()) event.preventDefault();
    });
}

// Gør en tabelrække klikbar og mulig at åbne med Enter/mellemrum fra tastaturet.
export function makeRowActivatable(row, onActivate) {
    row.tabIndex = 0;
    row.addEventListener("click", () => onActivate());
    row.addEventListener("keydown", (event) => {
        // Kun når selve rækken har fokus - ikke når man trykker Enter på en knap i rækken
        if (event.target !== row) return;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onActivate();
        }
    });
}

// Tabelcelle med tekst. Manglende værdi vises som "N/A".
export function textCell(value, className) {
    const cell = document.createElement("td");
    cell.textContent = value ?? "N/A";
    if (className) cell.className = className;
    return cell;
}

// Sidens statusbesked ("Indlæser...", tom liste, fejl), der skifter plads med sidens indhold.
// content er de elementer, der skjules, mens beskeden vises, og vises igen med showContent().
//
// Brug:
//   const status = statusMessage(app.querySelector("#status"), [table]);
//   status.show("Kan ikke hente data. Prøv venligst igen.");
//   status.showContent();
export function statusMessage(el, content = []) {
    return {
        show(text) {
            el.textContent = text;
            el.hidden = false;
            content.forEach(element => { element.hidden = true; });
        },
        showContent() {
            el.hidden = true;
            content.forEach(element => { element.hidden = false; });
        }
    };
}

// Markup til statusbeskeden, som den ser ud mens siden henter data
export function statusMarkup() {
    return `<p id="status">Indlæser...</p>`;
}

// Sætter teksten i et status-felt. state ("success"/"error") styrer farven via data-state i CSS'en.
// Uden argumenter ryddes feltet.
export function setStatus(el, text = "", state = null) {
    el.textContent = text;
    if (state) {
        el.dataset.state = state;
    } else {
        delete el.dataset.state;
    }
}
