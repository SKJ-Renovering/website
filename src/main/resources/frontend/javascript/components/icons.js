// Alle SVG-ikoner samlet ét sted. Alle er dekorative (aria-hidden), så knappen eller linket
// rundt om skal selv have en tekst eller aria-label.
//
// Brug:
//   import { ICONS } from "../components/icons.js";
//   `<button aria-label="Luk">${ICONS.close()}</button>`
//
// Ikoner uden width/height får deres størrelse fra CSS'en.

// Fælles indpakning til streg-ikonerne (24x24, runde ender)
function strokeIcon(paths, { size = null, strokeWidth = 2 } = {}) {
    const dimensions = size ? ` width="${size}" height="${size}"` : "";
    return `<svg${dimensions} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

export const ICONS = {
    // ---- Knapper ----

    // ✕ til at lukke pop-ups
    close: (size = 18) => strokeIcon(`<path d="M18 6 6 18M6 6l12 12"/>`, { size }),
    // Blyant til "Redigér"
    edit: (size = 18) => strokeIcon(`<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>`, { size }),
    // Notesblok til den interne note (components/note-panel.js)
    note: (size = 18) => strokeIcon(`<path d="M15 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M15 3v5h5"/><path d="M8 13h8M8 17h5"/>`, { size }),
    // Skraldespand til "Slet"
    trash: (size = 18) => strokeIcon(`<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>`, { size }),
    // ---- Tekst-editoren i "Skriv svar" ----

    listBullet: (size = 18) => strokeIcon(`<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>`, { size }),
    listOrdered: (size = 18) => strokeIcon(`<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 5h1v4M4 9h2" stroke-width="1.6"/><path d="M4 14.5a1 1 0 0 1 2 0c0 .8-2 1.6-2 3h2" stroke-width="1.6"/>`, { size }),
    link: (size = 18) => strokeIcon(`<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>`, { size }),
    clearFormat: (size = 18) => strokeIcon(`<path d="M4 7V5h12v2M10 5l-3 14M5 19h6"/><path d="m15 14 5 5M20 14l-5 5"/>`, { size }),

    // Tre lodrette prikker til rækkemenuen
    moreVertical: (size = 18) =>
        `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`,

    // ---- Pile ----

    // Store pile til slideshows (forrige/næste)
    arrowLeft: (size = 24) =>
        `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 4L7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>`,
    arrowRight: (size = 24) =>
        `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>`,
    // Pil med streg, til "Se alle"-links
    arrowLink: (size = 16) => strokeIcon(`<path d="M5 12h14M13 6l6 6-6 6"/>`, { size }),
    // Små vinkler til tabeller og sidevælgere
    chevronLeft: (size = 16) => strokeIcon(`<path d="m15 6-6 6 6 6"/>`, { size }),
    chevronRight: (size = 16) => strokeIcon(`<path d="m9 6 6 6-6 6"/>`, { size }),

    // ---- Status ----

    lock: (size = 15) => strokeIcon(`<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`, { size }),
    // Flueben, fx når en liste er tom
    check: () => strokeIcon(`<path d="M5 12.5l4.5 4.5L19 7.5"/>`, { strokeWidth: 1.5 }),

    // ---- Dashboard-skinnen ----

    overview: () => strokeIcon(`<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>`),
    inbox: () => strokeIcon(`<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>`),
    archive: () => strokeIcon(`<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>`),
    home: () => strokeIcon(`<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>`),
    logout: () => strokeIcon(`<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>`),
};
