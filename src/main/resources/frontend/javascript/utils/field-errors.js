// Viser serverens valideringsfejl (error.errors fra api.js) ved de felter, de handler om.

// Serverens beskeder er på engelsk og oversættes her. Længdebeskeden indeholder et tal og matches derfor med et regulært udtryk.
const MESSAGES = {
    "This field is required": "Skal udfyldes",
    "Please enter a valid email address": "Skriv en gyldig e-mailadresse, fx navn@mail.dk",
    "Please enter a valid phone number": "Skriv et gyldigt telefonnummer med 8-15 cifre"
};
const MAX_LENGTH = /^Must be at most (\d+) characters$/;
const FALLBACK = "Feltet er ikke udfyldt korrekt";

export function fieldErrorText(message) {
    if (MESSAGES[message]) return MESSAGES[message];
    const max = MAX_LENGTH.exec(message ?? "");
    if (max) return `Må højst være ${Number(max[1]).toLocaleString("da-DK")} tegn`;
    return FALLBACK;
}

// Tekst-editoren er ikke et formularfelt, så den findes via data-field-error i stedet for name
function findField(form, name) {
    const element = form.elements.namedItem(name);
    if (element instanceof HTMLElement) {
        return { target: element, after: element };
    }
    const editor = form.querySelector(`[data-field-error="${CSS.escape(name)}"]`);
    if (editor) {
        const content = editor.querySelector('[contenteditable="true"]') ?? editor;
        return { target: content, after: editor.querySelector(".rich-editor__box") ?? content };
    }
    return null;
}

function clearField(target) {
    target.removeAttribute("aria-invalid");
    const id = target.dataset.fieldErrorId;
    if (id) {
        document.getElementById(id)?.remove();
        const describedBy = (target.getAttribute("aria-describedby") ?? "")
            .split(" ").filter(part => part && part !== id).join(" ");
        if (describedBy) {
            target.setAttribute("aria-describedby", describedBy);
        } else {
            target.removeAttribute("aria-describedby");
        }
        delete target.dataset.fieldErrorId;
    }
}

let nextId = 0;

// Markeringen forsvinder, så snart brugeren retter i feltet.
// Returnerer true, hvis mindst ét felt blev markeret, og fokus derfor er flyttet til det.
export function showFieldErrors(form, errors) {
    clearFieldErrors(form);
    if (!errors) return false;

    let first = null;
    for (const [name, message] of Object.entries(errors)) {
        const field = findField(form, name);
        if (!field) continue; // fx "request", som ikke handler om ét bestemt felt

        const {target, after} = field;
        const hint = document.createElement("span");
        hint.className = "field-error";
        hint.id = `field-error-${++nextId}`;
        hint.textContent = fieldErrorText(message);
        after.insertAdjacentElement("afterend", hint);

        target.setAttribute("aria-invalid", "true");
        target.dataset.fieldErrorId = hint.id;
        const describedBy = target.getAttribute("aria-describedby");
        target.setAttribute("aria-describedby", describedBy ? `${describedBy} ${hint.id}` : hint.id);
        target.addEventListener("input", () => clearField(target), {once: true});

        first ??= target;
    }

    first?.focus();
    return first !== null;
}

export function clearFieldErrors(form) {
    form.querySelectorAll("[data-field-error-id]").forEach(clearField);
}
