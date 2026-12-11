package com.banditdev.website.DTO;

import com.banditdev.website.model.Request;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;

// En forespørgsel i indbakken, som den sendes til dashboardet (GET /api/employee/requests).
// Felterne hedder det samme som før i JSON, så frontend'en (views/dashboard.js) ikke skal ændres.
// Kun de felter indbakken bruger er med, så ændringer i entity'en ikke slår igennem til browseren.
public record InboxRequestDTO(
        Long requestId,
        String customerFirstName,
        String customerLastName,
        String customerEmail,
        String customerPhoneNumber,
        String requestBody,
        @JsonProperty("isRead") Boolean isRead,
        LocalDateTime dateTimeReceived,
        LocalDateTime dateTimeFirstRead,
        String note
) {

    public static InboxRequestDTO from(Request request) {
        return new InboxRequestDTO(
                request.getRequestId(),
                request.getCustomerFirstName(),
                request.getCustomerLastName(),
                request.getCustomerEmail(),
                request.getCustomerPhoneNumber(),
                request.getRequestBody(),
                request.getIsRead(),
                request.getDateTimeReceived(),
                request.getDateTimeFirstRead(),
                request.getNote()
        );
    }
}
