// Alle kald til backend'en samlet ét sted, så man kan se hele API'et frontend'en bruger.
// Nye endpoints tilføjes nederst i filen.
//
// Brug:
//   import { fetchInboxRequests, deleteRequest } from "../utils/api.js";
//   const requests = await fetchInboxRequests();
//
// Fejlsvar (alt andet end 2xx) kastes som en Error med error.status,
// så kalderen kan skelne fx en 400 fra andre fejl. Ved valideringsfejl har den også
// error.errors med serverens beskeder pr. felt (ellers null).

// Feltfejlene fra et fejlsvar, eller null hvis svaret ikke har nogen (fx 404, 500 eller ikke-JSON)
async function readFieldErrors(response) {
    try {
        const body = await response.json();
        return body && typeof body.errors === "object" ? body.errors : null;
    } catch {
        return null;
    }
}

// Sender et kald og returnerer svaret som JSON (eller null, hvis svaret er tomt, fx 204).
// body sendes som JSON, hvis den er angivet.
export async function apiFetch(url, { method = "GET", body } = {}) {
    const options = { method };
    if (body !== undefined) {
        options.headers = { "Content-Type": "application/json" };
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    // Login er udløbet: Spring Security har sendt kaldet videre til login-siden (HTML i stedet for JSON).
    // Send brugeren til login-siden i stedet for at vise en fejl.
    if (response.redirected && new URL(response.url).pathname === "/login") {
        window.location.href = "/login";
        const error = new Error("Ikke logget ind");
        error.status = 401;
        throw error;
    }

    if (!response.ok) {
        const error = new Error("HTTP " + response.status);
        error.status = response.status;
        // Ved valideringsfejl (400) sender serveren hvilke felter der er forkerte:
        // { errors: { customerEmail: "Please enter a valid email address" } }. Se utils/field-errors.js.
        error.errors = await readFieldErrors(response);
        throw error;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

// ---- Offentlig (kunder) ----

// Sender en ny tilbudsforespørgsel. Returnerer den oprettede forespørgsel ({ requestId, dateTimeReceived }).
export function createRequest(dto) {
    return apiFetch("/api/requests", { method: "POST", body: dto });
}

// ---- Indbakke (medarbejdere) ----

// Alle forespørgsler i indbakken (dem der ikke er besvaret endnu)
export function fetchInboxRequests() {
    return apiFetch("/api/employee/requests");
}

// Antal ulæste forespørgsler i indbakken, til tallet i skinnen
export async function fetchUnreadCount() {
    const requests = await fetchInboxRequests();
    return requests.filter(request => !request.isRead).length;
}

// Opdaterer kundens oplysninger på en forespørgsel. Svarer 204 uden body.
export function updateRequest(id, dto) {
    return apiFetch(`/api/employee/requests/${id}`, { method: "PATCH", body: dto });
}

export function deleteRequest(id) {
    return apiFetch(`/api/employee/requests/${id}`, { method: "DELETE" });
}

// Markerer en forespørgsel som læst eller ulæst
export function setReadStatus(id, isRead) {
    const action = isRead ? "read" : "unread";
    return apiFetch(`/api/employee/requests/${id}/${action}`, { method: "PATCH" });
}

// Gemmer den interne note. Tom tekst sletter noten. Svarer 204.
export function saveNote(id, note) {
    return apiFetch(`/api/employee/requests/${id}/note`, { method: "PATCH", body: { note } });
}

// ---- Svar til kunden ----

// Mailen som kunden vil få den ({ from, to, subject, html }). Sender og gemmer intet.
export function previewReply(id, reply) {
    return apiFetch(`/api/employee/requests/${id}/reply/preview`, { method: "POST", body: reply });
}

// Sender svaret og flytter forespørgslen til arkivet. Svarer 204.
// error.status 502: mailen kunne ikke sendes, og intet er arkiveret.
export function sendReply(id, reply) {
    return apiFetch(`/api/employee/requests/${id}/reply`, { method: "POST", body: reply });
}

// ---- Arkiv ----

// Hele arkivet, nyeste svar først
export function fetchArchive() {
    return apiFetch("/api/employee/archived-requests");
}

// Gemmer den interne note på en arkiveret forespørgsel. Tom tekst sletter noten. Svarer 204.
export function saveArchivedNote(id, note) {
    return apiFetch(`/api/employee/archived-requests/${id}/note`, { method: "PATCH", body: { note } });
}

// ---- Oversigt ----

// Statistik og lister til oversigten for de sidste `days` dage (7, 14 eller 31)
export function fetchOverview(days) {
    return apiFetch("/api/employee/overview?days=" + days);
}
