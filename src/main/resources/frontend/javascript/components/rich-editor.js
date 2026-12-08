// Lille tekst-editor med værktøjslinje: fed, kursiv, understreget, punktliste, nummereret liste, link
// og "fjern formatering". Bruges i "Skriv svar" (components/reply-composer.js).
// Tastaturgenveje virker også: Ctrl/Cmd + B, I og U.
// Editoren laver HTML. Serveren renser den (ReplyHtml.java), før den vises, sendes eller gemmes.
// Kræver css/dashboard/request-dialog.css.
//
// Brug:
//   html += richEditorMarkup({ id: "reply-body", label: "Besked" });
//   const editor = setUpRichEditor(container.querySelector(".rich-editor"));
//   editor.setHtml("<div>Hej</div>");  editor.getHtml();  editor.isEmpty();  editor.focus();

import { ICONS } from "./icons.js";
import { sanitizeRichText } from "../utils/rich-text.js";

// Knapperne i værktøjslinjen. command er navnet til document.execCommand.
const TOOLS = [
    { command: "bold", label: "Fed (Ctrl+B)", content: "<b>B</b>", toggle: true },
    { command: "italic", label: "Kursiv (Ctrl+I)", content: "<i>I</i>", toggle: true },
    { command: "underline", label: "Understreget (Ctrl+U)", content: "<u>U</u>", toggle: true },
    { separator: true },
    { command: "insertUnorderedList", label: "Punktliste", content: ICONS.listBullet(), toggle: true },
    { command: "insertOrderedList", label: "Nummereret liste", content: ICONS.listOrdered(), toggle: true },
    { separator: true },
    { command: "link", label: "Indsæt link", content: ICONS.link() },
    { command: "removeFormat", label: "Fjern formatering", content: ICONS.clearFormat() }
];

export function richEditorMarkup({ id, label }) {
    const buttons = TOOLS.map(tool => tool.separator
        ? `<span class="rich-editor__separator" aria-hidden="true"></span>`
        : `<button type="button" class="rich-editor__tool" data-command="${tool.command}" aria-label="${tool.label}" title="${tool.label}"${tool.toggle ? ` aria-pressed="false"` : ""}>${tool.content}</button>`
    ).join("");

    return `
        <div class="rich-editor">
            <span class="rich-editor__label" id="${id}-label">${label}</span>
            <div class="rich-editor__box">
                <div class="rich-editor__toolbar" role="toolbar" aria-label="Formatering" aria-controls="${id}">${buttons}</div>
                <div class="rich-editor__link" hidden>
                    <label for="${id}-link">Link-adresse</label>
                    <input type="text" id="${id}-link" inputmode="url" placeholder="https://www.eksempel.dk eller navn@mail.dk">
                    <button type="button" class="request-dialog__button request-dialog__button--secondary" data-link-action="insert">Indsæt</button>
                    <button type="button" class="request-dialog__button request-dialog__button--secondary" data-link-action="cancel">Annuller</button>
                    <span class="rich-editor__link-error" role="alert"></span>
                </div>
                <div class="rich-editor__content" id="${id}" contenteditable="true" role="textbox"
                     aria-multiline="true" aria-labelledby="${id}-label" spellcheck="true"></div>
            </div>
        </div>`;
}

// "www.skj.dk" -> "https://www.skj.dk", "navn@mail.dk" -> "mailto:navn@mail.dk". null hvis det ikke ligner et link.
function normalizeLink(value) {
    const text = value.trim();
    if (text === "") return null;
    if (/^(https?:\/\/|mailto:)\S+$/i.test(text)) return text;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return "mailto:" + text;
    if (/^[^\s@/]+\.[^\s@]+$/.test(text)) return "https://" + text;
    return null;
}

export function setUpRichEditor(root) {
    const content = root.querySelector(".rich-editor__content");
    const toolbar = root.querySelector(".rich-editor__toolbar");
    const linkRow = root.querySelector(".rich-editor__link");
    const linkInput = linkRow.querySelector("input");
    const linkError = linkRow.querySelector(".rich-editor__link-error");
    const toggles = [...toolbar.querySelectorAll("[aria-pressed]")];

    let savedRange = null; // markeringen i teksten, mens man skriver link-adressen

    // Brug <b>/<i>/<u> og <div> pr. linje (ikke style="..."), så HTML'en er den samme i alle browsere
    function prepareCommands() {
        document.execCommand("styleWithCSS", false, false);
        document.execCommand("defaultParagraphSeparator", false, "div");
    }

    function selectionInEditor() {
        const selection = document.getSelection();
        return selection.rangeCount > 0 && content.contains(selection.getRangeAt(0).commonAncestorContainer);
    }

    // Knapperne viser, om markeringen allerede er fed, kursiv osv.
    function updateToolbar() {
        const active = selectionInEditor();
        for (const button of toggles) {
            const on = active && document.queryCommandState(button.dataset.command);
            button.setAttribute("aria-pressed", String(on));
        }
    }

    function restoreSelection() {
        content.focus();
        if (savedRange) {
            const selection = document.getSelection();
            selection.removeAllRanges();
            selection.addRange(savedRange);
        }
    }

    function openLinkRow() {
        const selection = document.getSelection();
        savedRange = selectionInEditor() ? selection.getRangeAt(0).cloneRange() : null;
        const existing = selection.anchorNode?.parentElement?.closest("a");
        linkInput.value = existing && content.contains(existing) ? existing.getAttribute("href").replace(/^mailto:/, "") : "";
        linkError.textContent = "";
        linkRow.hidden = false;
        linkInput.focus();
    }

    function closeLinkRow({ returnFocus = true } = {}) {
        linkRow.hidden = true;
        linkError.textContent = "";
        if (returnFocus) restoreSelection();
        savedRange = null;
    }

    function insertLink() {
        const href = normalizeLink(linkInput.value);
        if (!href) {
            linkError.textContent = "Skriv en webadresse (fx www.skj.dk) eller en e-mail.";
            linkInput.focus();
            return;
        }
        restoreSelection();
        prepareCommands();
        const selection = document.getSelection();
        if (selection.isCollapsed) {
            // Ingen markeret tekst: indsæt selve adressen som link
            const link = document.createElement("a");
            link.href = href;
            link.textContent = linkInput.value.trim();
            document.execCommand("insertHTML", false, link.outerHTML);
        } else {
            document.execCommand("createLink", false, href);
        }
        content.dispatchEvent(new Event("input", { bubbles: true })); // gem kladden
        closeLinkRow({ returnFocus: false });
        content.focus();
        updateToolbar();
    }

    // mousedown i stedet for click, så markeringen i teksten ikke forsvinder, når man trykker på en knap
    toolbar.addEventListener("mousedown", (event) => {
        if (event.target.closest(".rich-editor__tool")) event.preventDefault();
    });

    toolbar.addEventListener("click", (event) => {
        const button = event.target.closest(".rich-editor__tool");
        if (!button) return;
        const { command } = button.dataset;
        if (command === "link") {
            openLinkRow();
            return;
        }
        if (!selectionInEditor()) content.focus();
        prepareCommands();
        document.execCommand(command, false, null);
        if (command === "removeFormat") document.execCommand("unlink", false, null);
        content.dispatchEvent(new Event("input", { bubbles: true }));
        updateToolbar();
    });

    // Piletaster flytter mellem knapperne i værktøjslinjen
    toolbar.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        const buttons = [...toolbar.querySelectorAll(".rich-editor__tool")];
        const index = buttons.indexOf(document.activeElement);
        if (index === -1) return;
        event.preventDefault();
        const step = event.key === "ArrowRight" ? 1 : -1;
        buttons[(index + step + buttons.length) % buttons.length].focus();
    });

    linkRow.querySelector('[data-link-action="insert"]').addEventListener("click", insertLink);
    linkRow.querySelector('[data-link-action="cancel"]').addEventListener("click", () => closeLinkRow());
    linkInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            insertLink();
        } else if (event.key === "Escape") {
            event.preventDefault(); // lukker kun link-feltet, ikke hele pop-uppen
            event.stopPropagation();
            closeLinkRow();
        }
    });

    // Indsat tekst (fx fra Word eller en hjemmeside) bliver almindelig tekst, så fremmed formatering ikke følger med
    content.addEventListener("paste", (event) => {
        event.preventDefault();
        const text = event.clipboardData?.getData("text/plain") ?? "";
        prepareCommands();
        document.execCommand("insertText", false, text);
    });

    // Træk-og-slip af HTML eller filer ind i teksten er slået fra af samme grund
    content.addEventListener("drop", (event) => event.preventDefault());

    // Ctrl/Cmd + K åbner link-feltet, som i de fleste mailprogrammer
    content.addEventListener("keydown", (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            openLinkRow();
        }
    });

    document.addEventListener("selectionchange", () => {
        if (root.isConnected) updateToolbar();
    });

    // Klik på "Besked" sætter markøren i teksten, ligesom en almindelig <label>
    root.querySelector(".rich-editor__label").addEventListener("click", () => content.focus());

    return {
        getHtml() {
            return content.innerHTML;
        },
        setHtml(html) {
            content.innerHTML = sanitizeRichText(html);
            closeLinkRow({ returnFocus: false });
            updateToolbar();
        },
        isEmpty() {
            return content.textContent.trim() === "";
        },
        // Markøren i starten af den første tomme linje efter hilsenen, ellers til sidst
        focus() {
            content.focus();
            const selection = document.getSelection();
            const range = document.createRange();
            const isEmptyLine = (line) => line?.tagName === "DIV" && line.textContent.trim() === "";
            // Den midterste af de tomme linjer mellem "Tak for din henvendelse." og "Med venlig hilsen"
            const emptyLine = [...content.children].find((line, i) => i > 0 && isEmptyLine(line) && isEmptyLine(line.nextElementSibling));
            if (emptyLine) {
                range.setStart(emptyLine.nextElementSibling, 0);
            } else {
                range.selectNodeContents(content);
                range.collapse(false);
            }
            selection.removeAllRanges();
            selection.addRange(range);
        }
    };
}
