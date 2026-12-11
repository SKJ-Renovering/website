// Fejlsvar kastes som en Error med error.status og, ved valideringsfejl, error.errors med serverens beskeder pr. felt.

// null, hvis svaret ikke har feltfejl, fx ved 404, 500 eller et svar der ikke er JSON
async function readFieldErrors(response) {
    try {
        const body = await response.json();
        return body && typeof body.errors === "object" ? body.errors : null;
    } catch {
        return null;
    }
}

// Returnerer null, hvis svaret er tomt, fx ved 204
export async function apiFetch(url, { method = "GET", body } = {}) {
    const options = { method };
    if (body !== undefined) {
        options.headers = { "Content-Type": "application/json" };
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    // Er login udløbet, sender Spring Security kaldet videre til login-siden, så vi får HTML i stedet for JSON
    if (response.redirected && new URL(response.url).pathname === "/login") {
        window.location.href = "/login";
        const error = new Error("Ikke logget ind");
        error.status = 401;
        throw error;
    }

    if (!response.ok) {
        const error = new Error("HTTP " + response.status);
        error.status = response.status;
        error.errors = await readFieldErrors(response);
        throw error;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

export function createRequest(dto) {
    return apiFetch("/api/requests", { method: "POST", body: dto });
}

export function fetchInboxRequests() {
    return apiFetch("/api/employee/requests");
}

export async function fetchUnreadCount() {
    const requests = await fetchInboxRequests();
    return requests.filter(request => !request.isRead).length;
}

export function updateRequest(id, dto) {
    return apiFetch(`/api/employee/requests/${id}`, { method: "PATCH", body: dto });
}

export function deleteRequest(id) {
    return apiFetch(`/api/employee/requests/${id}`, { method: "DELETE" });
}

export function setReadStatus(id, isRead) {
    const action = isRead ? "read" : "unread";
    return apiFetch(`/api/employee/requests/${id}/${action}`, { method: "PATCH" });
}

// Tom tekst sletter noten
export function saveNote(id, note) {
    return apiFetch(`/api/employee/requests/${id}/note`, { method: "PATCH", body: { note } });
}

// Sender og gemmer intet. Returnerer { from, to, subject, html }.
export function previewReply(id, reply) {
    return apiFetch(`/api/employee/requests/${id}/reply/preview`, { method: "POST", body: reply });
}

// error.status 502 betyder, at mailen ikke kunne sendes, og at intet er arkiveret
export function sendReply(id, reply) {
    return apiFetch(`/api/employee/requests/${id}/reply`, { method: "POST", body: reply });
}

export function fetchArchive() {
    return apiFetch("/api/employee/archived-requests");
}

// Tom tekst sletter noten
export function saveArchivedNote(id, note) {
    return apiFetch(`/api/employee/archived-requests/${id}/note`, { method: "PATCH", body: { note } });
}

// days skal være 7, 14 eller 31
export function fetchOverview(days) {
    return apiFetch("/api/employee/overview?days=" + days);
}
