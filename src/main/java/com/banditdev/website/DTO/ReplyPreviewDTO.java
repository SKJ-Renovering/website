package com.banditdev.website.DTO;

// Forhåndsvisning af et svar: mailen som HTML (samme skabelon som den der sendes) og dens "konvolut".
public record ReplyPreviewDTO(String from, String to, String subject, String html) {
}
