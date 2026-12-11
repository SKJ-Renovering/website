// Den interne note bruges både i indbakken og i arkivet. Den gemmes automatisk, kort efter man holder pause
// med at skrive, så der er ingen Gem-knap. Fejler en gemning, prøves igen ved næste tastetryk.
//
// CSS'en lægger elementerne i et gitter og forventer denne rækkefølge i samme section:
// <h3>, noteToggleMarkup(), kundens besked og noteCardMarkup().

import { ICONS } from "./icons.js";

const SAVE_DELAY_MS = 800;
// Samme grænse som MAX_NOTE_LENGTH i RequestService
const MAX_NOTE_LENGTH = 5000;

const PLUS_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;

export function noteToggleMarkup({ id }) {
    return `
        <button type="button" class="note-toggle note-toggle--empty" aria-expanded="false" aria-controls="${id}">
            <span class="note-toggle__icon note-toggle__icon--add">${PLUS_ICON}</span>
            <span class="note-toggle__icon note-toggle__icon--note" hidden>${ICONS.note(16)}</span>
            <span class="note-toggle__label">Tilføj note</span>
            <span class="note-toggle__dot" hidden></span>
        </button>`;
}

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

    let current = null;
    let pending = null;   // {request, text} der venter på at blive gemt
    let timer = null;
    let queue = Promise.resolve(); // gemninger sendes én ad gangen, så den nyeste altid ender med at vinde

    function setStatus(text = "", state = "") {
        status.textContent = text;
        status.dataset.state = state;
    }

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
        card.parentElement.classList.toggle("request-dialog__message--note-open", open);
        toggle.hidden = open;
        toggle.setAttribute("aria-expanded", String(open));
        if (!focus) return;
        if (open) {
            field.focus();
            field.setSelectionRange(field.value.length, field.value.length);
        } else {
            toggle.focus();
        }
    }

    // request huskes sammen med teksten, så en note, der når at blive gemt efter et skift til en anden
    // forespørgsel, stadig havner på den rigtige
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
        load(request) {
            saveNow(); // gemmer en ventende note til den forrige forespørgsel
            current = request;
            field.value = request.note ?? "";
            setStatus();
            updateToggle();
            setOpen(false, { focus: false });
        },
        flush: saveNow
    };
}
