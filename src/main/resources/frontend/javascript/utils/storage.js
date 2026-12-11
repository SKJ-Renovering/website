// localStorage kan være slået fra, fx i et privat vindue. Så huskes valget bare ikke, og siden virker stadig.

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
        // Valget gælder så kun, indtil siden lukkes
    }
}
