package com.banditdev.website.DTO;

import com.banditdev.website.model.ArchivedRequest;

import java.time.LocalDateTime;

// En arkiveret forespørgsel som den sendes til dashboardet.
// employeeName er navnet på den medarbejder der svarede (null hvis medarbejderen ikke findes).
public record ArchivedRequestDTO(
        Long archivedRequestId,
        Long oldRequestId,
        String customerFirstName,
        String customerLastName,
        String customerEmail,
        String customerPhoneNumber,
        String requestBody,
        LocalDateTime dateTimeReceived,
        LocalDateTime dateTimeFirstRead,
        LocalDateTime dateTimeReplied,
        String employeeName,
        String replySubject,
        String replyBody,
        String note
) {

    public static ArchivedRequestDTO from(ArchivedRequest archived, String employeeName) {
        return new ArchivedRequestDTO(
                archived.getRequestId(),
                archived.getOldRequestId(),
                archived.getCustomerFirstName(),
                archived.getCustomerLastName(),
                archived.getCustomerEmail(),
                archived.getCustomerPhoneNumber(),
                archived.getRequestBody(),
                archived.getDateTimeReceived(),
                archived.getDateTimeFirstRead(),
                archived.getDateTimeReplied(),
                employeeName,
                archived.getReplySubject(),
                archived.getReplyBody(),
                archived.getNote()
        );
    }
}
