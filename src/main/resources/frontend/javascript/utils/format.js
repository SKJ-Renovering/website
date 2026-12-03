"use strict";

// Fælles formatering til dashboard-siderne

// Formaterer "2026-11-26T10:00:00" til dansk dato/tid
export function formatDate(dateString) {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleString("da-DK", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

// Kun dato, f.eks. "26.11.2026"
export function formatDay(dateString) {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("da-DK", {dateStyle: "short"});
}

export function fullName(request) {
    return request.customerFirstName + " " + request.customerLastName;
}

// Antal kalenderdage mellem modtaget og besvaret. null hvis en af datoerne mangler.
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
