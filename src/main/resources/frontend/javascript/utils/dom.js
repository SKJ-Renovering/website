// Lukker en <dialog> via knapperne i closeSelector, klik på baggrunden og Esc.
// canClose kan blokere al lukning, fx mens der gemmes.
export function setupDialogClose(dialog, { closeSelector = null, canClose = () => true } = {}) {
    const close = () => {
        if (canClose()) dialog.close();
    };

    if (closeSelector) {
        dialog.querySelectorAll(closeSelector).forEach((button) => button.addEventListener("click", close));
    }

    // Både tryk og slip skal ske på baggrunden, så pop-uppen ikke lukker, når man markerer tekst og slipper udenfor
    let pressedOnBackdrop = false;
    dialog.addEventListener("pointerdown", (event) => {
        pressedOnBackdrop = event.target === dialog;
    });
    dialog.addEventListener("click", (event) => {
        const releasedOnBackdrop = event.target === dialog;
        if (pressedOnBackdrop && releasedOnBackdrop) close();
        pressedOnBackdrop = false;
    });

    // "cancel" er Esc-tasten
    dialog.addEventListener("cancel", (event) => {
        if (!canClose()) event.preventDefault();
    });
}

export function makeRowActivatable(row, onActivate) {
    row.tabIndex = 0;
    row.addEventListener("click", () => onActivate());
    row.addEventListener("keydown", (event) => {
        // Kun når selve rækken har fokus, ikke når man trykker Enter på en knap i rækken
        if (event.target !== row) return;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onActivate();
        }
    });
}

export function textCell(value, className) {
    const cell = document.createElement("td");
    cell.textContent = value ?? "N/A";
    if (className) cell.className = className;
    return cell;
}

// Statusbesked der skifter plads med sidens indhold: content skjules, mens beskeden vises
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

export function statusMarkup() {
    return `<p id="status">Indlæser...</p>`;
}

// state ("success" eller "error") styrer farven via data-state i CSS'en. Uden tekst ryddes feltet.
export function setStatus(el, text = "", state = null) {
    el.textContent = text;
    if (state) {
        el.dataset.state = state;
    } else {
        delete el.dataset.state;
    }
}
