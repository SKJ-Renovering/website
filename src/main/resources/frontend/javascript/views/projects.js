// Siden "Projekter" (/projekter): slideshow af tidligere projekter + detaljevisning af ét projekt.
// Kræver css/layout.css, css/components/slider.css og css/pages/projects.css.
//
// Tekster og billeder står i content/projects-content.js.
// Slideshowet af projekter er components/project-showcase.js,
// og detaljevisningen (pop-up med billeder) er components/project-dialog.js.

import { siteHeader, siteFooter } from "../components/layout.js";
import { requestFormMarkup, initRequestForm } from "../components/request-form.js";
import { showcaseMarkup, initShowcase } from "../components/project-showcase.js";
import { projectDialogMarkup, initProjectDialog } from "../components/project-dialog.js";
import { PROJECTS_INTRO, PROJECT_LIST, PROJECTS_CTA, SUMMARY_MAX_CHARS } from "../content/projects-content.js";

function intro() {
    return `
    <section class="container pj-intro">
        <h1>${PROJECTS_INTRO.title}</h1>
        <p class="pj-intro__lead">${PROJECTS_INTRO.lead}</p>
    </section>`;
}

function cta() {
    return `
    <section class="cta-band cta-band--large">
        <div class="container cta-band__inner">
            <div>
                <h2>${PROJECTS_CTA.title}</h2>
                <p class="cta-band__text">${PROJECTS_CTA.text}</p>
            </div>
            <button type="button" class="btn" data-open-request-form>${PROJECTS_CTA.buttonLabel}</button>
        </div>
    </section>`;
}

export function renderProjects(root) {
    root.innerHTML = [
        siteHeader(),
        intro(),
        showcaseMarkup(PROJECT_LIST, { label: PROJECTS_INTRO.sliderLabel, summaryMax: SUMMARY_MAX_CHARS }),
        cta(),
        siteFooter(),
        projectDialogMarkup(),
        requestFormMarkup(),
    ].join("\n");

    initRequestForm(root);

    const dialog = initProjectDialog(root, PROJECT_LIST);
    initShowcase(root, PROJECT_LIST, {
        summaryMax: SUMMARY_MAX_CHARS,
        onOpen: (i) => dialog.open(i),
    });
}
