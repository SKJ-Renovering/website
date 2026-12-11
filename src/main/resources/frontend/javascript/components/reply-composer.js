// "Skriv svar"-fanen i pop-uppen for én forespørgsel, og forhåndsvisningen før mailen sendes.
// Mailen bygges og sendes af serveren (POST /api/employee/requests/{id}/reply), så forhåndsvisningen
// viser præcis den mail kunden får, med logo og firmaoplysninger nederst.
// Kræver css/dashboard/request-dialog.css og css/components/form.css.
//
// Brug (se views/dashboard.js):
//   html += replyPanelMarkup() inde i pop-uppen, og replyPreviewMarkup() ved siden af den
//   const composer = setUpReplyComposer(panel, previewDialog, { onSent: (request, row) => ... });
//   composer.load(request, row);   // når pop-uppen åbnes

import { fullName } from "../utils/format.js";
import { previewReply, sendReply } from "../utils/api.js";
import { setupDialogClose, setStatus } from "../utils/dom.js";
import { loadSetting, saveSetting } from "../utils/storage.js";
import { dialogHeaderMarkup } from "./request-details.js";
import { richEditorMarkup, setUpRichEditor } from "./rich-editor.js";
import { looksLikeHtml, textToHtml } from "../utils/rich-text.js";
import { showFieldErrors, clearFieldErrors } from "../utils/field-errors.js";

// Samme grænse som på serveren (RequestService). Beskedens længde tjekkes af serveren.
const MAX_SUBJECT_LENGTH = 200;
const DEFAULT_SUBJECT = "Vedr. din forespørgsel til SKJ Renovering";
const DRAFT_KEY_PREFIX = "skj.replyDraft.";

// Udkastet som HTML til editoren (én <div> pr. linje). Kundens navn indsættes som tekst, ikke HTML.
function defaultBody(request) {
    return textToHtml(`Hej ${request.customerFirstName},\n\nTak for din henvendelse.\n\n\n\nMed venlig hilsen\n\nSKJ Renovering`);
}

export function replyPanelMarkup() {
    return `
        <form class="form reply-form" autocomplete="off" novalidate>
            <div class="reply-form__fields">
                <p class="reply-form__to">Til <span class="reply-form__to-address" data-field="to"></span></p>
                <label>Emne
                    <input type="text" name="subject" required maxlength="${MAX_SUBJECT_LENGTH}">
                </label>
                ${richEditorMarkup({id: "reply-body", label: "Besked"})}
                <p class="reply-form__hint">
                    <span>Logo og firmaoplysninger kommer automatisk nederst i mailen.</span>
                    <span data-field="draft-status" aria-live="polite"></span>
                </p>
                <p class="form-status" role="status"></p>
            </div>
            <div class="request-dialog__actions">
                <button type="button" class="dash-button dash-button--secondary" data-action="preview">Forhåndsvis</button>
                <button type="submit" class="dash-button dash-button--primary">Send svar</button>
            </div>
        </form>`;
}

export function replyPreviewMarkup() {
    return `
        <dialog class="dialog request-dialog reply-preview" aria-labelledby="reply-preview-title">
            ${dialogHeaderMarkup({titleId: "reply-preview-title"})}
            <dl class="request-dialog__details reply-preview__envelope">
                <div><dt>Fra</dt><dd data-field="from"></dd></div>
                <div><dt>Til</dt><dd data-field="to"></dd></div>
                <div><dt>Emne</dt><dd data-field="subject"></dd></div>
            </dl>
            <div class="reply-preview__body">
                <iframe class="reply-preview__frame" title="Forhåndsvisning af mailen" sandbox></iframe>
                <p class="form-status" role="status"></p>
            </div>
            <div class="request-dialog__actions">
                <button type="button" class="dash-button dash-button--secondary" data-action="back">Tilbage til redigering</button>
                <button type="button" class="dash-button dash-button--primary" data-action="send">Send nu</button>
            </div>
        </dialog>`;
}

// Tekst til medarbejderen, når serveren afviser
function errorText(error) {
    switch (error.status) {
        case 400: return "Emne og besked skal udfyldes. Emnet må højst være 200 tegn og beskeden 10.000 tegn.";
        case 404: return "Forespørgslen findes ikke længere. Luk pop-uppen og genindlæs siden.";
        case 502: return "Svaret blev ikke sendt, fordi mailserveren ikke svarede. Din tekst er gemt, så du kan prøve igen.";
        default: return "Noget gik galt. Din tekst er gemt, så du kan prøve igen.";
    }
}

export function setUpReplyComposer(panel, previewDialog, { onSent }) {
    const form = panel.querySelector(".reply-form");
    const to = form.querySelector('[data-field="to"]');
    const draftStatus = form.querySelector('[data-field="draft-status"]');
    const formStatus = form.querySelector(".form-status");
    const formButtons = form.querySelectorAll(".request-dialog__actions button");
    const editor = setUpRichEditor(form.querySelector(".rich-editor"));
    // Så serverens fejl for "body" kan vises ved editoren (se utils/field-errors.js)
    form.querySelector(".rich-editor").dataset.fieldError = "body";

    const preview = setUpPreview(previewDialog);
    let current = null; // {request, row}
    let draftTimer = null;

    function draftKey() {
        return DRAFT_KEY_PREFIX + current.request.requestId;
    }

    function readForm() {
        return { subject: form.elements.subject.value, body: editor.getHtml() };
    }

    // Kladden gemmes i browseren pr. forespørgsel, så teksten ikke forsvinder, hvis pop-uppen lukkes
    function saveDraft() {
        if (!current) return;
        saveSetting(draftKey(), JSON.stringify(readForm()));
        const time = new Date().toLocaleTimeString("da-DK", { hour: "2-digit", minute: "2-digit" });
        draftStatus.textContent = `· Kladde gemt kl. ${time}`;
    }

    function clearDraft(requestId) {
        try {
            localStorage.removeItem(DRAFT_KEY_PREFIX + requestId);
        } catch {
            // localStorage er slået fra: der er heller ingen kladde at fjerne
        }
    }

    function loadDraft(request) {
        try {
            const draft = JSON.parse(loadSetting(DRAFT_KEY_PREFIX + request.requestId));
            if (draft && typeof draft.subject === "string" && typeof draft.body === "string") return draft;
        } catch {
            // Ingen eller ødelagt kladde: start forfra
        }
        return null;
    }

    form.addEventListener("input", () => {
        clearTimeout(draftTimer);
        draftTimer = setTimeout(saveDraft, 600);
        setStatus(formStatus);
    });

    function setBusy(busy) {
        formButtons.forEach(button => { button.disabled = busy; });
    }

    // Både "Forhåndsvis" og "Send svar" viser mailen først. Den sendes først fra forhåndsvisningen.
    async function showPreview() {
        if (!form.reportValidity()) return;
        if (editor.isEmpty()) {
            setStatus(formStatus, "Skriv en besked til kunden, før du sender.", "error");
            editor.focus();
            return;
        }
        const reply = readForm();
        saveDraft();
        setBusy(true);
        setStatus(formStatus, "Henter forhåndsvisning...");
        try {
            const mail = await previewReply(current.request.requestId, reply);
            setStatus(formStatus);
            preview.open(mail, reply, current);
        } catch (error) {
            // Ved en 400 markeres emne og/eller besked med serverens besked. Ellers vises den samlede tekst.
            if (error.status === 400 && showFieldErrors(form, error.errors)) {
                setStatus(formStatus, "Ret de markerede felter, og prøv igen.", "error");
            } else {
                setStatus(formStatus, errorText(error), "error");
            }
            console.error(error);
        } finally {
            setBusy(false);
        }
    }

    form.querySelector('[data-action="preview"]').addEventListener("click", showPreview);
    form.addEventListener("submit", (event) => {
        event.preventDefault(); // ellers sender browseren formularen og genindlæser siden
        showPreview();
    });

    preview.onSend(async ({ reply, request, row }) => {
        await sendReply(request.requestId, reply);
        clearTimeout(draftTimer);
        clearDraft(request.requestId);
        onSent(request, row);
    });

    return {
        // Fylder formularen for en forespørgsel: en gemt kladde, ellers et udkast med kundens fornavn
        load(request, row) {
            current = { request, row };
            clearTimeout(draftTimer);
            setStatus(formStatus);
            clearFieldErrors(form);
            to.textContent = request.customerEmail;

            const draft = loadDraft(request);
            form.elements.subject.value = draft?.subject ?? DEFAULT_SUBJECT;
            // Kladder fra før editoren havde formatering er almindelig tekst
            const draftBody = draft && !looksLikeHtml(draft.body) ? textToHtml(draft.body) : draft?.body;
            editor.setHtml(draftBody ?? defaultBody(request));
            draftStatus.textContent = draft ? "· Kladde hentet" : "";
        },
        focus() {
            editor.focus();
        }
    };
}

// Pop-uppen med mailen som kunden får den. "Send nu" sender, "Tilbage til redigering" lukker den.
function setUpPreview(dialog) {
    const title = dialog.querySelector("#reply-preview-title");
    const meta = dialog.querySelector(".request-dialog__meta");
    const from = dialog.querySelector('[data-field="from"]');
    const to = dialog.querySelector('[data-field="to"]');
    const subject = dialog.querySelector('[data-field="subject"]');
    const frame = dialog.querySelector(".reply-preview__frame");
    const status = dialog.querySelector(".form-status");
    const sendButton = dialog.querySelector('[data-action="send"]');
    const backButton = dialog.querySelector('[data-action="back"]');

    let current = null; // {reply, request, row}
    let sendHandler = null;

    setupDialogClose(dialog, {
        closeSelector: '.request-dialog__close, [data-action="back"]',
        canClose: () => !sendButton.disabled
    });

    sendButton.addEventListener("click", async () => {
        if (!current || !sendHandler) return;
        sendButton.disabled = true;
        backButton.disabled = true;
        setStatus(status, "Sender...");
        try {
            await sendHandler(current);
            sendButton.disabled = false; // før close(), da canClose ellers blokerer
            backButton.disabled = false;
            dialog.close();
        } catch (error) {
            setStatus(status, errorText(error), "error");
            console.error(error);
        } finally {
            sendButton.disabled = false;
            backButton.disabled = false;
        }
    });

    return {
        onSend(handler) {
            sendHandler = handler;
        },
        open(mail, reply, { request, row }) {
            current = { reply, request, row };
            setStatus(status);
            title.textContent = `Send svar til ${fullName(request)}?`;
            meta.textContent = "Sådan ser mailen ud hos kunden. Den kan ikke trækkes tilbage, når den er sendt.";
            from.textContent = mail.from;
            to.textContent = mail.to;
            subject.textContent = mail.subject;
            // Mailen vises i en sandboxed iframe, så dens HTML ikke kan påvirke dashboardet
            frame.srcdoc = mail.html;
            dialog.showModal();
            sendButton.focus();
        }
    };
}
