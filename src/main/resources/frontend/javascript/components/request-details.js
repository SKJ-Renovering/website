import { formatDate } from "../utils/format.js";
import { ICONS } from "./icons.js";

// actions er ekstra knapper som HTML, der står til venstre for ✕
export function dialogHeaderMarkup({ titleId, title = "", actions = "" }) {
    const closeButton = `<button type="button" class="icon-button request-dialog__close" aria-label="Luk" title="Luk">${ICONS.close()}</button>`;
    return `
            <div class="request-dialog__header">
                <div>
                    <h2 id="${titleId}">${title}</h2>
                    <div class="request-dialog__meta"></div>
                </div>
                ${actions ? `<div class="request-dialog__header-actions">${actions}${closeButton}</div>` : closeButton}
            </div>`;
}

export function renderEmail(link, email) {
    link.textContent = email;
    link.href = "mailto:" + encodeURIComponent(email);
}

export function renderPhone(el, phoneNumber) {
    el.replaceChildren();
    if (!phoneNumber) {
        el.textContent = "Ikke oplyst";
        return;
    }
    const link = document.createElement("a");
    link.textContent = phoneNumber;
    link.href = "tel:" + phoneNumber.replace(/\s/g, "");
    el.appendChild(link);
}

// Mangler tidspunktet, vises trinnet i tidslinjen som en hul prik
export function renderFirstRead(textEl, stepEl, dateTimeFirstRead, emptyText) {
    const hasFirstRead = Boolean(dateTimeFirstRead);
    textEl.textContent = hasFirstRead ? formatDate(dateTimeFirstRead) : emptyText;
    stepEl.classList.toggle("archive-timeline__step--missing", !hasFirstRead);
}
