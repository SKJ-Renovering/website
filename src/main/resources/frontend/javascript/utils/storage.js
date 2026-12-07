// Små indstillinger, der huskes i browseren (fx antal rækker per side).
// localStorage kan være slået fra (fx i et privat vindue) - så huskes valget bare ikke,
// og siden virker stadig.

// Returnerer den gemte tekst, eller null hvis intet er gemt eller localStorage ikke virker
export function loadSetting(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

export function saveSetting(key, value) {
    try {
        localStorage.setItem(key, String(value));
    } catch {
        // Kan ikke gemmes: valget gælder så kun indtil siden lukkes
    }
}
