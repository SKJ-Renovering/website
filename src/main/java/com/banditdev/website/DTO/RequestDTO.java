package com.banditdev.website.DTO;

public record RequestDTO(String customerFirstName,
                         String customerLastName,
                         String customerEmail,
                         String customerPhoneNumber,
                         String requestBody) {
}
