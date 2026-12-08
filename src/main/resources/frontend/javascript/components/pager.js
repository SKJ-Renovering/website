// Sidevælger til lange lister: "Vis pr. side", "1–15 af 120" og knapper til siderne.
// Listen deles op her i frontend - pageren holder styr på side og antal, og siden tegner selv rækkerne.
// Kræver css/components/pager.css.
//
// Brug:
//   html += pagerMarkup({ id: "archive", label: "Sider i arkivet", sizes: [15, 25, 50] });
//   ... app.innerHTML = html;
//   const pager = createPager(app.querySelector(".pager"), {
//       sizes: [15, 25, 50],
//       storageKey: "skj.archive.pageSize",          // valgfri: husk valgt antal i browseren
//       scrollTarget: app.querySelector(".dash-main"), // valgfri: rul hertil ved sideskift
//       onPage: (start, end) => renderRows(list.slice(start, end))
//   });
//   pager.setTotal(list.length); // viser side 1

import { ICONS } from "./icons.js";
import { loadSetting, saveSetting } from "../utils/storage.js";

export function pagerMarkup({ id, label, sizes }) {
    const sizeOptions = sizes.map(size => `<option value="${size}">${size}</option>`).join("");
    return `
        <nav class="pager" aria-label="${label}" hidden>
            <div class="pager__info">
                <label for="${id}-page-size">Vis pr. side</label>
                <select id="${id}-page-size" class="pager__size">${sizeOptions}</select>
                <span class="pager__range" aria-live="polite"></span>
            </div>
            <div class="pager__pages"></div>
        </nav>`;
}

// Sidetal der skal vises, fx [0, 1, 2, 3, "gap", 9]. Første og sidste side vises altid.
function pageItems(current, total) {
    if (total <= 7) {
        return [...Array(total).keys()];
    }
    const pages = new Set([0, total - 1, current - 1, current, current + 1]);
    if (current <= 3) [1, 2, 3, 4].forEach(p => pages.add(p));
    if (current >= total - 4) [total - 5, total - 4, total - 3, total - 2].forEach(p => pages.add(p));

    const sorted = [...pages].filter(p => p >= 0 && p < total).sort((a, b) => a - b);
    const items = [];
    sorted.forEach((p, i) => {
        if (i > 0 && p - sorted[i - 1] > 1) items.push("gap");
        items.push(p);
    });
    return items;
}

export function createPager(nav, { sizes, storageKey = null, scrollTarget = null, onPage }) {
    const sizeSelect = nav.querySelector(".pager__size");
    const range = nav.querySelector(".pager__range");
    const pageButtons = nav.querySelector(".pager__pages");

    let total = 0;
    let currentPage = 0;
    const saved = storageKey ? Number(loadSetting(storageKey)) : null;
    let size = sizes.includes(saved) ? saved : sizes[0];
    sizeSelect.value = String(size);

    function pageButton(content, label, targetPage, {current = false, disabled = false} = {}) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pager__button";
        button.innerHTML = content;
        button.setAttribute("aria-label", label);
        button.disabled = disabled;
        if (current) button.setAttribute("aria-current", "page");
        if (!disabled && !current) {
            button.addEventListener("click", () => showPage(targetPage, {focus: true}));
        }
        return button;
    }

    function renderButtons(page, totalPages) {
        const buttons = [pageButton(ICONS.chevronLeft(), "Forrige side", page - 1, {disabled: page === 0})];
        for (const item of pageItems(page, totalPages)) {
            if (item === "gap") {
                const gap = document.createElement("span");
                gap.className = "pager__gap";
                gap.setAttribute("aria-hidden", "true");
                gap.textContent = "…";
                buttons.push(gap);
            } else {
                buttons.push(pageButton(String(item + 1), "Side " + (item + 1), item, {current: item === page}));
            }
        }
        buttons.push(pageButton(ICONS.chevronRight(), "Næste side", page + 1, {disabled: page >= totalPages - 1}));
        pageButtons.replaceChildren(...buttons);
    }

    // Viser én side. page starter ved 0. focus flytter fokus til den nye side-knap (ved klik i pageren).
    function showPage(page, {focus = false} = {}) {
        const totalPages = Math.max(1, Math.ceil(total / size));
        const safePage = Math.min(Math.max(page, 0), totalPages - 1);
        const start = safePage * size;
        const end = Math.min(start + size, total);
        currentPage = safePage;

        onPage(start, end);
        range.textContent = `${start + 1}–${end} af ${total}`;
        renderButtons(safePage, totalPages);

        if (focus) {
            pageButtons.querySelector('[aria-current="page"]')?.focus();
            scrollTarget?.scrollIntoView({block: "start"});
        }
    }

    // Nyt antal per side: start forfra på side 1
    sizeSelect.addEventListener("change", () => {
        size = Number(sizeSelect.value);
        if (storageKey) saveSetting(storageKey, size);
        showPage(0);
    });

    return {
        // Nyt antal elementer i listen: vis side 1.
        // keepPage: true bliver på den nuværende side (fx efter en række er redigeret eller slettet).
        // Hvis siden ikke findes længere, vises den sidste side.
        setTotal(count, {keepPage = false} = {}) {
            total = count;
            showPage(keepPage ? currentPage : 0);
        },
        showPage
    };
}
