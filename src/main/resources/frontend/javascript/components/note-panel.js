// Den interne note på en forespørgsel. Bruges både i indbakken og i arkivet, og kan ændres begge steder.
// Kræver css/dashboard/request-dialog.css.
//
// Lukket: en lille knap ved "Besked fra kunden". Uden note er den nedtonet og siger "Tilføj note".
// Med note siger den "Note" og har en orange prik.
// Åben: knappen bliver til en note-seddel, der folder sig nedad ved siden af kundens besked. Noten gemmes automatisk, kort efter man holder
// pause med at skrive, så der er ingen Gem-knap. Går det galt (fx intet net), står der "Ikke gemt",
// og den prøver igen ved næste tastetryk. Det er ok at miste lidt tekst.
//
// Brug: knap og seddel ligger i samme <section class="request-dialog__message request-dialog__message--with-note">,
// i denne rækkefølge: <h3>, knappen, kundens besked, sedlen (CSS'en sætter dem i et gitter):
//   `<h3>Besked fra kunden</h3>${noteToggleMarkup({ id })}<p class="request-dialog__body"></p>${noteCardMarkup({ id })}`
//   const notes = setUpNotePanel(root, { save: (request, note) => saveNote(request.requestId, note) });
//   notes.load(request);   // når pop-uppen åbnes. request.note opdateres, når noten er gemt.
//   notes.flush();         // gem med det samme, fx når pop-uppen lukkes
//
// I arkivet: save gemmer via saveArchivedNote i stedet (se views/archive.js).

import { ICONS } from "./icons.js";

// Så længe skal der være stille i feltet, før noten gemmes
const SAVE_DELAY_MS = 800;
// Samme grænse som MAX_NOTE_LENGTH i RequestService
const MAX_NOTE_LENGTH = 5000;

const PLUS_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;

// Knappen der åbner sedlen
export function noteToggleMarkup({ id }) {
    return `
        <button type="button" class="note-toggle note-toggle--empty" aria-expanded="false" aria-controls="${id}">
            <span class="note-toggle__icon note-toggle__icon--add">${PLUS_ICON}</span>
            <span class="note-toggle__icon note-toggle__icon--note" hidden>${ICONS.note(16)}</span>
            <span class="note-toggle__label">Tilføj note</span>
            <span class="note-toggle__dot" hidden></span>
        </button>`;
}

// Selve sedlen. Står til højre for kundens besked og er skjult, indtil man åbner den.
export function noteCardMarkup({ id }) {
    return `
        <aside class="note-card-col" id="${id}" aria-labelledby="${id}-title" hidden>
            <div class="note-card">
                <div class="note-card__head">
                    <h3 class="note-card__title" id="${id}-title">${ICONS.note(16)}Intern note</h3>
                    <button type="button" class="icon-button note-card__close" aria-label="Luk noten" title="Luk noten">${ICONS.close(16)}</button>
                </div>
                <label class="sr-only" for="${id}-field">Intern note</label>
                <textarea class="note-card__field" id="${id}-field" maxlength="${MAX_NOTE_LENGTH}"
                          placeholder="Skriv en note til dig selv eller kollegerne …"></textarea>
                <p class="note-card__status" role="status"></p>
                <p class="note-card__hint">Kun for medarbejdere. Kunden ser den aldrig.</p>
            </div>
        </aside>`;
}

function isBlank(text) {
    return !text || text.trim() === "";
}

export function setUpNotePanel(root, { save }) {
    const toggle = root.querySelector(".note-toggle");
    const addIcon = toggle.querySelector(".note-toggle__icon--add");
    const noteIcon = toggle.querySelector(".note-toggle__icon--note");
    const label = toggle.querySelector(".note-toggle__label");
    const dot = toggle.querySelector(".note-toggle__dot");
    const card = root.querySelector(".note-card-col");
    const field = root.querySelector(".note-card__field");
    const status = root.querySelector(".note-card__status");

    let current = null;   // forespørgslen der vises nu
    let pending = null;   // {request, text} der venter på at blive gemt
    let timer = null;
    let queue = Promise.resolve(); // gemninger sendes én ad gangen, så den nyeste altid vinder

    function setStatus(text = "", state = "") {
        status.textContent = text;
        status.dataset.state = state;
    }

    // Knappen: nedtonet med + uden note, note-ikon og orange prik kun når der findes en gemt note
    function updateToggle() {
        const hasNote = !isBlank(current?.note);
        toggle.classList.toggle("note-toggle--empty", !hasNote);
        addIcon.hidden = hasNote;
        noteIcon.hidden = !hasNote;
        dot.hidden = !hasNote;
        label.textContent = hasNote ? "Note" : "Tilføj note";
    }

    function setOpen(open, { focus = true } = {}) {
        card.hidden = !open;
        // Beskeden gør plads til sedlen, kun mens den er åben
        card.parentElement.classList.toggle("request-dialog__message--note-open", open);
        toggle.hidden = open;
        toggle.setAttribute("aria-expanded", String(open));
        if (!focus) return;
        if (open) {
            field.focus();
            // Markøren sidst i en eksisterende note
            field.setSelectionRange(field.value.length, field.value.length);
        } else {
            toggle.focus();
        }
    }

    function saveNow() {
        clearTimeout(timer);
        if (!pending) return queue;
        const { request, text } = pending;
        pending = null;

        queue = queue.then(async () => {
            try {
                await save(request, text);
                request.note = isBlank(text) ? null : text;
                if (request === current) {
                    setStatus(isBlank(text) ? "Noten er slettet" : "Gemt");
                    updateToggle();
                }
            } catch (error) {
                console.error(error);
                if (request === current) {
                    setStatus("Ikke gemt. Prøver ved næste tast.", "error");
                }
            }
        });
        return queue;
    }

    toggle.addEventListener("click", () => setOpen(true));
    root.querySelector(".note-card__close").addEventListener("click", () => {
        saveNow();
        setOpen(false);
    });

    field.addEventListener("input", () => {
        if (!current) return;
        pending = { request: current, text: field.value };
        setStatus("Gemmer …");
        clearTimeout(timer);
        timer = setTimeout(saveNow, SAVE_DELAY_MS);
    });

    return {
        // Viser noten for en ny forespørgsel. Sedlen starter altid lukket.
        load(request) {
            saveNow(); // en ventende note til den forrige forespørgsel gemmes først
            current = request;
            field.value = request.note ?? "";
            setStatus();
            updateToggle();
            setOpen(false, { focus: false });
        },
        // Gemmer med det samme, hvis der er noget der venter
        flush: saveNow
    };
}
