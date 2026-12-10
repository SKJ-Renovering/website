package com.banditdev.website.model;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "requests")
public class Request {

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

    private String customerPhoneNumber;

    @Column(nullable = false)
    private Boolean isRead = false;

    // Medarbejderen der sidst markerede forespørgslen som læst. null når den er ulæst.
    // Fremmednøgle til employees.employee_id (se database.sql).
    @Column(name = "last_read_by_employee_id", nullable = true)
    private Long lastReadByEmployeeId;

    // Første gang forespørgslen blev læst. Sættes kun hvis den er tom, og nulstilles når forespørgslen
    // markeres som ulæst (fx hvis en medarbejder kom til at åbne den). Derfor er der ingen almindelig setter.
    // Ikke updatable = false: feltet er tomt ved oprettelsen og skal kunne sættes ved en senere opdatering.
    @Column(name = "date_time_first_read", nullable = true)
    private LocalDateTime dateTimeFirstRead;

    @Column(nullable = false)
    private Boolean isReplied = false;

    @Column(nullable = false, updatable = false)
    private LocalDateTime dateTimeReceived;

    // Intern note til medarbejderne (se note-panel.js). null = ingen note. Sendes aldrig til kunden.
    @Column(columnDefinition = "TEXT")
    private String note;

    public Request() {
    }

    public Request(String requestBody, String customerFirstName,
                   String customerLastName, String customerEmail,
                   String customerPhoneNumber) {

        this.requestBody = requestBody;
        this.customerFirstName = customerFirstName;
        this.customerLastName = customerLastName;
        this.customerEmail = customerEmail;
        this.customerPhoneNumber = customerPhoneNumber;
        this.isRead = false;
        this.isReplied = false;
        this.dateTimeReceived = LocalDateTime.now();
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

    public Boolean getIsRead() {
        return isRead;
    }

    public void setIsRead(Boolean isRead) {
        this.isRead = isRead;
    }

    public Long getLastReadByEmployeeId() {
        return lastReadByEmployeeId;
    }

    public void setLastReadByEmployeeId(Long lastReadByEmployeeId) {
        this.lastReadByEmployeeId = lastReadByEmployeeId;
    }

    public LocalDateTime getDateTimeFirstRead() {
        return dateTimeFirstRead;
    }

    // Gemmer tidspunktet, men kun hvis der ikke allerede er et. Et eksisterende tidspunkt bliver aldrig overskrevet.
    public void markFirstReadIfUnset(LocalDateTime readAt) {
        if (this.dateTimeFirstRead == null) {
            this.dateTimeFirstRead = readAt;
        }
    }

    // Fjerner tidspunktet igen, når forespørgslen markeres som ulæst
    public void clearFirstRead() {
        this.dateTimeFirstRead = null;
    }

    public Boolean getIsReplied() {
        return isReplied;
    }

    public void setIsReplied(Boolean isReplied) {
        this.isReplied = isReplied;
    }

    public LocalDateTime getDateTimeReceived() {
        return dateTimeReceived;
    }

    public void setDateTimeReceived(LocalDateTime dateTimeReceived) {
        this.dateTimeReceived = dateTimeReceived;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    // Leaves out customer personal data (name, email, phone, message) so it never ends up in logs.
    @Override
    public String toString() {
        return "Request{" +
                "requestId=" + requestId +
                ", isRead=" + isRead +
                ", lastReadByEmployeeId=" + lastReadByEmployeeId +
                ", dateTimeFirstRead=" + dateTimeFirstRead +
                ", isReplied=" + isReplied +
                ", dateTimeReceived=" + dateTimeReceived +
                '}';
    }
}
