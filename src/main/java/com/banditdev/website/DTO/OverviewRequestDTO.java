package com.banditdev.website.DTO;

import com.banditdev.website.model.Request;

import java.time.LocalDateTime;

// En forespørgsel i oversigtens lister "Ulæst" og "Læst".
// readByEmployeeName er null for ulæste, og når medarbejderen ikke findes.
public record OverviewRequestDTO(
        Long requestId,
        String customerFirstName,
        String customerLastName,
        LocalDateTime dateTimeReceived,
        String readByEmployeeName
) {

    public static OverviewRequestDTO from(Request request, String readByEmployeeName) {
        return new OverviewRequestDTO(
                request.getRequestId(),
                request.getCustomerFirstName(),
                request.getCustomerLastName(),
                request.getDateTimeReceived(),
                readByEmployeeName
        );
    }
}
