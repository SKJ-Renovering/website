"use strict";

// Én collator til hele modulet: æ/ø/å efter z, "2" før "10", uden forskel på store og små bogstaver
const collator = new Intl.Collator("da", {numeric: true, sensitivity: "base"});

// null, undefined og "" tæller som manglende; 0 er en rigtig værdi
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

// Filtrerer og sorterer uden at ændre items. Viewet bestemmer, hvilke felter der søges og sorteres på.
export function filterAndSort(items, {query = "", searchValues, sortValue, sortKey = null, direction = "ascending"}) {
    const q = (query ?? "").trim().toLowerCase();

    const matches = q === ""
        ? [...items]
        : items.filter(item => searchValues(item).some(value =>
            String(value ?? "").toLowerCase().includes(q)));

    // Ingen sortering valgt: behold serverens rækkefølge (nyeste først)
    if (!sortKey) return matches;

    // matches er allerede en kopi, så sort() må gerne ændre den
    return matches.sort((a, b) =>
        compareValues(sortValue(a, sortKey), sortValue(b, sortKey), direction));
}

// Kalder onChange med søgeteksten, hver gang feltet ændres
export function setUpSearch(input, onChange) {
    input.addEventListener("input", () => onChange(input.value));
}

// Gør kolonneoverskrifter med <button data-sort="..."> klikbare.
// Klik på samme kolonne vender retningen; en ny kolonne starter stigende.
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

        // Kun den aktive kolonne har aria-sort
        for (const th of thead.querySelectorAll("th[aria-sort]")) {
            th.removeAttribute("aria-sort");
        }
        button.closest("th").setAttribute("aria-sort", direction);

        onChange({sortKey, direction});
    });
}
