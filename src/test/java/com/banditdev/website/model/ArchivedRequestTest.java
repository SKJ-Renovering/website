package com.banditdev.website.model;

import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class ArchivedRequestTest {

    // toString() bruges fx i logs og fejlbeskeder, så kundens personoplysninger må ikke stå i den
    @Test
    void toString_leavesOutPersonalDataReplyAndNote() {
        ArchivedRequest archived = new ArchivedRequest(
                3L,
                LocalDateTime.of(2026, 12, 2, 9, 0),
                LocalDateTime.of(2026, 12, 1, 10, 0),
                "12345678",
                "anna@mail.dk",
                "Hansen",
                "Anna",
                "Jeg vil gerne have en ny terrasse",
                42L,
                LocalDateTime.of(2026, 12, 1, 11, 0));
        archived.setReply("Tilbud på terrasse", "<p>Hej Anna, her er vores tilbud</p>");
        archived.setNote("Kunden foretrækker lærketræ");

        String text = archived.toString();

        assertThat(text)
                .doesNotContain("Anna", "Hansen", "anna@mail.dk", "12345678",
                        "terrasse", "Tilbud", "lærketræ")
                .contains("oldRequestId=42", "employeeId=3", "hasReply=true", "hasNote=true");
    }
}
