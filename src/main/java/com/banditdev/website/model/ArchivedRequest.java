
package com.banditdev.website.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "archived_requests")
public class ArchivedRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long requestId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String requestBody;

    @Column(nullable = false)
    private String customerFirstName;

    @Column(nullable = false)
    private String customerLastName;

    @Column(nullable = false)
    private String customerEmail;

    @Column(nullable = false)
    private Long oldRequestId;

    private String customerPhoneNumber;

    private LocalDateTime dateTimeReceived;

    @Column(name = "date_time_first_read", nullable = true, updatable = false)
    private LocalDateTime dateTimeFirstRead;

    private LocalDateTime dateTimeReplied;

    private Long employeeId;

    // Svaret der blev sendt til kunden fra indbakken. Tomt for forespørgsler arkiveret før svar-funktionen fandtes.
    private String replySubject;

    @Column(columnDefinition = "TEXT")
    private String replyBody;

    // Den interne note fra forespørgslen, som den så ud da den blev arkiveret. Kan kun læses i arkivet.
    @Column(columnDefinition = "TEXT")
    private String note;


    public ArchivedRequest() {
    }

    public ArchivedRequest(Long employeeId, LocalDateTime dateTimeReplied,
                           LocalDateTime dateTimeReceived, String customerPhoneNumber,
                           String customerEmail, String customerLastName,
                           String customerFirstName, String requestBody, Long oldRequestId,
                           LocalDateTime dateTimeFirstRead) {

        this.employeeId = employeeId;
        this.dateTimeReplied = dateTimeReplied;
        this.dateTimeReceived = dateTimeReceived;
        this.customerPhoneNumber = customerPhoneNumber;
        this.customerEmail = customerEmail;
        this.customerLastName = customerLastName;
        this.customerFirstName = customerFirstName;
        this.requestBody = requestBody;
        this.oldRequestId = oldRequestId;
        this.dateTimeFirstRead = dateTimeFirstRead;
    }


    // Getters and setters
    public Long getRequestId() {
        return requestId;
    }

    public String getRequestBody() {
        return requestBody;
    }

    public void setRequestBody(String requestBody) {
        this.requestBody = requestBody;
    }

    public String getCustomerFirstName() {
        return customerFirstName;
    }

    public void setCustomerFirstName(String customerFirstName) {
        this.customerFirstName = customerFirstName;
    }

    public String getCustomerLastName() {
        return customerLastName;
    }

    public void setCustomerLastName(String customerLastName) {
        this.customerLastName = customerLastName;
    }

    public String getCustomerEmail() {
        return customerEmail;
    }

    public void setCustomerEmail(String customerEmail) {
        this.customerEmail = customerEmail;
    }

    public String getCustomerPhoneNumber() {
        return customerPhoneNumber;
    }

    public void setCustomerPhoneNumber(String customerPhoneNumber) {
        this.customerPhoneNumber = customerPhoneNumber;
    }

    public LocalDateTime getDateTimeReceived() {
        return dateTimeReceived;
    }

    public void setDateTimeReceived(LocalDateTime dateTimeReceived) {
        this.dateTimeReceived = dateTimeReceived;
    }

    // Ingen setter: tidspunktet kommer fra den oprindelige forespørgsel og må ikke ændres i arkivet
    public LocalDateTime getDateTimeFirstRead() {
        return dateTimeFirstRead;
    }

    public LocalDateTime getDateTimeReplied() {
        return dateTimeReplied;
    }

    public void setDateTimeReplied(LocalDateTime dateTimeReplied) {
        this.dateTimeReplied = dateTimeReplied;
    }

    public Long getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(Long employeeId) {
        this.employeeId = employeeId;
    }

    public Long getOldRequestId() {
        return oldRequestId;
    }

    public void setOldRequestId(Long oldRequestId) {
        this.oldRequestId = oldRequestId;
    }

    public String getReplySubject() {
        return replySubject;
    }

    public String getReplyBody() {
        return replyBody;
    }

    // Emne og tekst sættes sammen, da de hører til samme sendte mail
    public void setReply(String replySubject, String replyBody) {
        this.replySubject = replySubject;
        this.replyBody = replyBody;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    // Udelader kundens personoplysninger (navn, e-mail, telefon, besked), svaret og noten,
    // så de aldrig havner i logs. Samme regel som Request.toString().
    @Override
    public String toString() {
        return "ArchivedRequest{" +
                "requestId=" + requestId +
                ", oldRequestId=" + oldRequestId +
                ", employeeId=" + employeeId +
                ", dateTimeReceived=" + dateTimeReceived +
                ", dateTimeFirstRead=" + dateTimeFirstRead +
                ", dateTimeReplied=" + dateTimeReplied +
                ", hasReply=" + (replyBody != null) +
                ", hasNote=" + (note != null) +
                '}';
    }
}
