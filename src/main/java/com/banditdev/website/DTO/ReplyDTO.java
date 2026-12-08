package com.banditdev.website.DTO;

// Medarbejderens svar til kunden, som det skrives i "Skriv svar" i indbakken.
// body er almindelig tekst. Linjeskift bevares i mailen.
public record ReplyDTO(String subject, String body) {
}
