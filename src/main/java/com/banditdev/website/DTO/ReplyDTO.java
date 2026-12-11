package com.banditdev.website.DTO;

// body er HTML fra tekst-editoren og renses af ReplyHtml.clean(), før den bruges til noget
public record ReplyDTO(String subject, String body) {
}
