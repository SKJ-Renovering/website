"use strict";

// Dansk sortering: æ/ø/å efter z, "2" før "10" og uden forskel på store og små bogstaver
const collator = new Intl.Collator("da", {numeric: true, sensitivity: "base"});

// 0 er en rigtig værdi og tæller ikke som tom
function isEmpty(value) {
    return value === null || value === undefined || value === "" || Number.isNaN(value);
}

// Tomme værdier kommer sidst i begge retninger, så de håndteres før retningen bruges
function compareValues(a, b, direction) {
    const aEmpty = isEmpty(a);
    const bEmpty = isEmpty(b);

    if (aEmpty && bEmpty) return 0;
    if (aEmpty) return 1;
    if (bEmpty) return -1;

    const result = typeof a === "number" && typeof b === "number"
        ? a - b
        : collator.compare(String(a), String(b));

    return direction === "descending" ? -result : result;
}

// Viewet bestemmer via searchValues og sortValue, hvilke felter der søges og sorteres på. items ændres ikke.
export function filterAndSort(items, {query = "", searchValues, sortValue, sortKey = null, direction = "ascending"}) {
    const q = (query ?? "").trim().toLowerCase();

    const matches = q === ""
        ? [...items]
        : items.filter(item => searchValues(item).some(value =>
            String(value ?? "").toLowerCase().includes(q)));

    // Uden valgt sortering beholdes serverens rækkefølge
    if (!sortKey) return matches;

    // matches er en kopi, så sort() ændrer ikke items
    return matches.sort((a, b) =>
        compareValues(sortValue(a, sortKey), sortValue(b, sortKey), direction));
}

export function setUpSearch(input, onChange) {
    input.addEventListener("input", () => onChange(input.value));
}

// Klik på samme kolonne vender retningen. En ny kolonne starter stigende.
export function setUpSortButtons(thead, onChange) {
    let sortKey = null;
    let direction = "ascending";

    thead.addEventListener("click", event => {
        const button = event.target.closest("button[data-sort]");
        if (!button) return;

        const key = button.dataset.sort;
        if (key === sortKey) {
            direction = direction === "ascending" ? "descending" : "ascending";
        } else {
            sortKey = key;
            direction = "ascending";
        }

        for (const th of thead.querySelectorAll("th[aria-sort]")) {
            th.removeAttribute("aria-sort");
        }
        button.closest("th").setAttribute("aria-sort", direction);

        onChange({sortKey, direction});
    });
}
