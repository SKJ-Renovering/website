package com.banditdev.website.DTO;

// Den interne note på en forespørgsel, som den sendes fra note-feltet i dashboardet.
// Tom eller null sletter noten.
public record NoteDTO(String note) {
}
