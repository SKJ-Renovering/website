// Detaljevisning af ét projekt: pop-up med billed-slideshow (slider.js med pile), titel og hele beskrivelsen.
// Kræver css/pages/projects.css, css/components/dialog.css og css/components/slider.css.
//
// Brug:
//   html += projectDialogMarkup();
//   ... root.innerHTML = html;
//   const dialog = initProjectDialog(root, PROJECT_LIST, { onClose });
//   dialog.open(index);

import { sliderMarkup, initSliders, destroySliders } from "./slider.js";
import { PROJECT_DIALOG } from "../content/projects-content.js";
import { pad2 } from "../utils/format.js";
import { setupDialogClose } from "../utils/dom.js";

export function projectDialogMarkup() {
    return `
    <dialog class="dialog pj-dialog" aria-labelledby="pj-dialog-title">
        <div class="pj-dialog__inner">
            <div class="pj-dialog__media"></div>
            <div class="pj-dialog__text">
                <div class="eyebrow pj-dialog__eyebrow"></div>
                <h2 id="pj-dialog-title" class="pj-dialog__title"></h2>
                <p class="pj-dialog__description"></p>
                <button type="button" class="btn btn--small pj-dialog__quote">${PROJECT_DIALOG.quoteLabel}</button>
            </div>
            <button type="button" class="pj-dialog__close" aria-label="${PROJECT_DIALOG.closeLabel}">
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M2 2l14 14M16 2L2 16" fill="none" stroke="currentColor" stroke-width="2"/></svg>
            </button>
        </div>
    </dialog>`;
}

export function initProjectDialog(root, projects, { onClose = () => {} } = {}) {
    const dialog = root.querySelector(".pj-dialog");
    const media = dialog.querySelector(".pj-dialog__media");
    const eyebrow = dialog.querySelector(".pj-dialog__eyebrow");
    const title = dialog.querySelector(".pj-dialog__title");
    const description = dialog.querySelector(".pj-dialog__description");
    const n = projects.length;
    let current = 0;

    const fill = (i) => {
        current = (i + n) % n;
        const p = projects[current];
        // Samme slideshow som på forsiden (automatisk skift, pause, streger) + pile.
        media.innerHTML = sliderMarkup(p.images, { className: "pj-dialog__slider", label: `Billeder fra ${p.title}`, arrows: true });
        initSliders(media);
        eyebrow.textContent = `${pad2(current + 1)} / ${pad2(n)} · ${p.category}`;
        title.textContent = p.title;
        description.textContent = p.description;
        dialog.querySelector(".pj-dialog__inner").classList.remove("is-entering");
        void dialog.offsetWidth; // genstart animationen
        dialog.querySelector(".pj-dialog__inner").classList.add("is-entering");
    };

    // ✕ og klik på den mørke baggrund lukker pop-uppen.
    setupDialogClose(dialog, { closeSelector: ".pj-dialog__close" });

    // "Få et tilbud" lukker projektet og åbner tilbudsformularen (components/request-form.js).
    dialog.querySelector(".pj-dialog__quote").addEventListener("click", () => {
        dialog.close();
        root.querySelector(".request-form")?.showModal();
    });

    dialog.addEventListener("close", () => {
        destroySliders(); // stop billed-slideshowets timer
        media.innerHTML = "";
        onClose(current);
    });

    return {
        open: (i) => {
            fill(i);
            dialog.showModal();
            dialog.querySelector(".pj-dialog__slider")?.focus();
        },
    };
}
