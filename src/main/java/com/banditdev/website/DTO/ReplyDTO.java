package com.banditdev.website.DTO;

// Medarbejderens svar til kunden, som det skrives i "Skriv svar" i indbakken.
// body er HTML fra tekst-editoren (fed, kursiv, lister, links). Den renses af ReplyHtml.clean(),
// før den bruges til noget.
public record ReplyDTO(String subject, String body) {
}
