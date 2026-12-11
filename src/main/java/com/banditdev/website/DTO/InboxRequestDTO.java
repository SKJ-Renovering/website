package com.banditdev.website.DTO;

import com.banditdev.website.model.Request;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;

// Kun de felter indbakken bruger, så ændringer i entity'en ikke slår igennem til browseren.
// @JsonProperty sikrer, at feltet hedder "isRead" i JSON, som frontend'en forventer.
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
