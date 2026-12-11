export function formatDate(dateString) {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleString("da-DK", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

export function formatDay(dateString) {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("da-DK", {dateStyle: "short"});
}

export function fullName(request) {
    return request.customerFirstName + " " + request.customerLastName;
}

// Tæller kalenderdage, ikke døgn, så noget modtaget kl. 23 og besvaret kl. 8 næste dag giver 1
export function replyDays(received, replied) {
    if (!received || !replied) return null;
    const start = new Date(received);
    const end = new Date(replied);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((end - start) / 86_400_000));
}

export function replyDaysText(days) {
    if (days === null) return "N/A";
    if (days === 0) return "Samme dag";
    if (days === 1) return "1 dag";
    return days + " dage";
}

// Fx "4 d 2 t" eller "5 t"
export function waitText(dateString, now = new Date()) {
    if (!dateString) return "N/A";
    const hours = Math.max(0, Math.floor((now - new Date(dateString)) / 3_600_000));
    const days = Math.floor(hours / 24);
    return days > 0 ? `${days} d ${hours % 24} t` : `${hours} t`;
}

// Fx "1 d 6 t", "3 t 20 min" eller "45 min"
export function durationText(minutes) {
    if (minutes === null || minutes === undefined) return "–";
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    const mins = minutes % 60;
    if (days > 0) return `${days} d ${hours} t`;
    if (hours > 0) return `${hours} t ${mins} min`;
    return `${mins} min`;
}

export function pad2(n) {
    return String(n).padStart(2, "0");
}

// Brug den altid, før data fra brugere eller databasen lægges i innerHTML
export function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
}
