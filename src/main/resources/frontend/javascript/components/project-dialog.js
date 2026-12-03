// Detaljevisning af ét projekt: pop-up med billed-slideshow (slider.js med pile), titel og hele beskrivelsen.
// Kræver css/projects.css og .fp-slider-reglerne i css/frontpage.css.
//
// Brug:
//   html += projectDialogMarkup();
//   ... root.innerHTML = html;
//   const dialog = initProjectDialog(root, PROJECT_LIST, { onChange, onClose });
//   dialog.open(index);

import { sliderMarkup, initSliders, destroySliders } from "./slider.js";
import { PROJECT_DIALOG } from "../content/projects-content.js";

export function projectDialogMarkup() {
    return `
    <dialog class="pj-dialog" aria-labelledby="pj-dialog-title">
        <div class="pj-dialog__inner">
            <div class="pj-dialog__media"></div>
            <div class="pj-dialog__text">
                <div class="eyebrow pj-dialog__eyebrow"></div>
                <h2 id="pj-dialog-title" class="pj-dialog__title"></h2>
                <p class="pj-dialog__description"></p>
                <div class="pj-dialog__footer">
                    <button type="button" class="btn btn--small pj-dialog__quote">${PROJECT_DIALOG.quoteLabel}</button>
                    <div class="pj-dialog__nav">
                        <button type="button" class="pj-dialog__step" data-step="-1">← ${PROJECT_DIALOG.prevLabel}</button>
                        <button type="button" class="pj-dialog__step" data-step="1">${PROJECT_DIALOG.nextLabel} →</button>
                    </div>
                </div>
            </div>
            <button type="button" class="pj-dialog__close" aria-label="${PROJECT_DIALOG.closeLabel}">
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M2 2l14 14M16 2L2 16" fill="none" stroke="currentColor" stroke-width="2"/></svg>
            </button>
        </div>
    </dialog>`;
}

export function initProjectDialog(root, projects, { onChange = () => {}, onClose = () => {} } = {}) {
    const dialog = root.querySelector(".pj-dialog");
    const media = dialog.querySelector(".pj-dialog__media");
    const eyebrow = dialog.querySelector(".pj-dialog__eyebrow");
    const title = dialog.querySelector(".pj-dialog__title");
    const description = dialog.querySelector(".pj-dialog__description");
    const nav = dialog.querySelector(".pj-dialog__nav");
    const n = projects.length;
    let current = 0;

    if (n < 2) nav.remove();

    const fill = (i) => {
        current = (i + n) % n;
        const p = projects[current];
        // Samme slideshow som på forsiden (automatisk skift, pause, streger) + pile.
        media.innerHTML = sliderMarkup(p.images, { className: "pj-dialog__slider", label: `Billeder fra ${p.title}`, arrows: true });
        initSliders(media);
        eyebrow.textContent = `${String(current + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")} · ${p.category}`;
        title.textContent = p.title;
        description.textContent = p.description;
        dialog.querySelector(".pj-dialog__inner").classList.remove("is-entering");
        void dialog.offsetWidth; // genstart animationen
        dialog.querySelector(".pj-dialog__inner").classList.add("is-entering");
    };

    dialog.querySelector(".pj-dialog__close").addEventListener("click", () => dialog.close());

    // Klik på den mørke baggrund lukker pop-uppen.
    dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
    });

    nav?.addEventListener("click", (e) => {
        const step = e.target.closest("[data-step]");
        if (!step) return;
        fill(current + Number(step.dataset.step));
        onChange(current);
    });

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
