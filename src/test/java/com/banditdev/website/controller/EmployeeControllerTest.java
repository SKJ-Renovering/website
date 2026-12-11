package com.banditdev.website.controller;

import com.banditdev.website.DTO.InboxRequestDTO;
import com.banditdev.website.DTO.NoteDTO;
import com.banditdev.website.DTO.ReplyDTO;
import com.banditdev.website.DTO.ReplyPreviewDTO;
import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.exception.MailDeliveryException;
import com.banditdev.website.exception.InvalidRequestException;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.DTO.ArchivedRequestDTO;
import com.banditdev.website.service.ArchivedRequestService;
import com.banditdev.website.service.RequestService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import com.banditdev.website.config.EmployeeUserDetails;
import com.banditdev.website.config.SecurityConfig;
import com.banditdev.website.service.EmployeeService;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithAnonymousUser;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.hasKey;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// Tester kun web-laget, og RequestService bliver mocket.
@WebMvcTest(EmployeeController.class)
@Import(SecurityConfig.class)
@WithMockUser
class EmployeeControllerTest {

    private static final String VALID_JSON = """
        {
        "customerFirstName":"Anna",
        "customerLastName":"Jensen",
        "customerEmail":"anna@mail.dk",
        "customerPhoneNumber":"12345678",
        "requestBody":"Ny beskrivelse"
        }
        """;

    // En ulæst forespørgsel i indbakken, som servicen returnerer den
    private static InboxRequestDTO inboxRequest(String phone, LocalDateTime received) {
        return new InboxRequestDTO(1L, "Anna", "Hansen", "anna@mail.dk", phone, "Body",
                false, received, null, null);
    }

    @Autowired
    private MockMvc mockMvc;

    // SecurityConfig skal bruge EmployeeService (login)
    @MockitoBean
    private EmployeeService employeeService;

    @MockitoBean
    private RequestService requestService;

    @MockitoBean
    private ArchivedRequestService archivedRequestService;

    @Test
    void getArchivedRequests_returnsJsonList() throws Exception {
        ArchivedRequestDTO dto = new ArchivedRequestDTO(141L, 87L, "Mette", "Lund", "mette@mail.dk", null,
                "Tre vinduer", LocalDateTime.of(2026, 11, 18, 9, 12), LocalDateTime.of(2026, 11, 18, 10, 5),
                LocalDateTime.of(2026, 11, 20, 14, 40), "Nicholai Bøggild",
                "Vedr. din forespørgsel", "Hej Mette, ...", "Ring før kl. 16");
        when(archivedRequestService.getArchivedRequests()).thenReturn(List.of(dto));

        mockMvc.perform(get("/api/employee/archived-requests"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].archivedRequestId").value(141))
                .andExpect(jsonPath("$[0].employeeName").value("Nicholai Bøggild"))
                .andExpect(jsonPath("$[0].dateTimeFirstRead").value("2026-11-18T10:05:00"))
                .andExpect(jsonPath("$[0].dateTimeReplied").value("2026-11-20T14:40:00"))
                .andExpect(jsonPath("$[0].replySubject").value("Vedr. din forespørgsel"))
                .andExpect(jsonPath("$[0].note").value("Ring før kl. 16"));
    }

    @Test
    void getArchivedRequests_emptyArchive_returnsEmptyJson() throws Exception {
        when(archivedRequestService.getArchivedRequests()).thenReturn(List.of());

        mockMvc.perform(get("/api/employee/archived-requests"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    @Test
    void getRequests_returnsJsonWithCorrectInformation() throws Exception {
        when(requestService.getInboxRequests())
                .thenReturn(List.of(inboxRequest("12345678", LocalDateTime.of(2026, 11, 26, 10, 0))));

        mockMvc.perform(get("/api/employee/requests"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].customerFirstName").value("Anna"))
                .andExpect(jsonPath("$[0].customerLastName").value("Hansen"))
                .andExpect(jsonPath("$[0].customerEmail").value("anna@mail.dk"))
                .andExpect(jsonPath("$[0].customerPhoneNumber").value("12345678"))
                .andExpect(jsonPath("$[0].dateTimeReceived").value("2026-11-26T10:00:00"))
                .andExpect(jsonPath("$[0].isRead").value(false))
                // Felter der ikke hører til indbakkens kontrakt, kommer ikke med
                .andExpect(jsonPath("$[0]").value(not(hasKey("isReplied"))))
                .andExpect(jsonPath("$[0]").value(not(hasKey("lastReadByEmployeeId"))));

        verify(requestService).getInboxRequests();
    }

    @Test
    void getRequests_returnsEmptyJson() throws Exception {
        when(requestService.getInboxRequests()).thenReturn(List.of());

        mockMvc.perform(get("/api/employee/requests"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    // Indbakken sorterer et manglende telefonnummer sidst. Det kræver, at feltet kommer med i JSON som null,
    // ikke udelades og ikke er "" eller "N/A".
    @Test
    void getRequests_missingPhoneNumber_isNullInJson() throws Exception {
        when(requestService.getInboxRequests())
                .thenReturn(List.of(inboxRequest(null, LocalDateTime.of(2026, 11, 26, 10, 0))));

        mockMvc.perform(get("/api/employee/requests"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value(hasKey("customerPhoneNumber")))
                .andExpect(jsonPath("$[0].customerPhoneNumber").value(nullValue()));
    }

    // Indbakken læser datoen med new Date() / Date.parse(). Den skal komme som ISO-8601 uden tidszone,
    // også med brøkdele af sekunder, som LocalDateTime.now() og MySQL giver i drift.
    @Test
    void getRequests_dateTimeReceivedWithFractionalSeconds_isIsoString() throws Exception {
        when(requestService.getInboxRequests())
                .thenReturn(List.of(inboxRequest("12345678", LocalDateTime.of(2026, 11, 26, 10, 0, 0, 123_456_789))));

        mockMvc.perform(get("/api/employee/requests"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].dateTimeReceived").value("2026-11-26T10:00:00.123456789"));
    }

    @Test
    @WithAnonymousUser
    void notLoggedIn_redirectsToLogin() throws Exception {
        mockMvc.perform(get("/api/employee/requests"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login"));
    }

    @Test
    void markAsRead_usesLoggedInEmployeeId() throws Exception {
        mockMvc.perform(patch("/api/employee/requests/1/read")
                        .with(user(new EmployeeUserDetails(3L, "david", "pw"))))
                .andExpect(status().isNoContent());

        verify(requestService).setReadStatus(1L, true, 3L);
    }

    // Man må ikke kunne udgive sig for en anden medarbejder ved at sende et id med
    @Test
    void markAsRead_ignoresEmployeeIdParameter() throws Exception {
        mockMvc.perform(patch("/api/employee/requests/1/read").param("employeeId", "99")
                        .with(user(new EmployeeUserDetails(3L, "david", "pw"))))
                .andExpect(status().isNoContent());

        verify(requestService).setReadStatus(1L, true, 3L);
    }

    @Test
    void markAsUnread_clearsEmployee() throws Exception {
        mockMvc.perform(patch("/api/employee/requests/1/unread"))
                .andExpect(status().isNoContent());

        verify(requestService).setReadStatus(1L, false, null);
    }

    @Test
    void deleteRequest_existing_returns204() throws Exception {
        mockMvc.perform(delete("/api/employee/requests/1"))
                .andExpect(status().isNoContent());

        verify(requestService).deleteRequestById(1L);
    }

    @Test
    void updateRequest_valid_returns204() throws Exception {
        mockMvc.perform(patch("/api/employee/requests/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_JSON))
                .andExpect(status().isNoContent());

        verify(requestService).updateRequest(1L,
                new RequestDTO("Anna",
                        "Jensen",
                        "anna@mail.dk",
                        "12345678",
                        "Ny beskrivelse"));
    }

    @Test
    void updateRequest_unknownId_returns404() throws Exception {
        doThrow(new RequestNotFoundException(99L)).when(requestService).updateRequest(eq(99L), any());

        mockMvc.perform(patch("/api/employee/requests/99")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_JSON))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateRequest_serviceRejects_returns400() throws Exception {
        doThrow(new InvalidRequestException(Map.of("customerEmail", "Please enter a valid email address")))
                .when(requestService).updateRequest(eq(1L), any());

        mockMvc.perform(patch("/api/employee/requests/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_JSON))
                .andExpect(status().isBadRequest());
    }

    // ---- Svar til kunden ----

    private static final String REPLY_JSON = """
        {"subject":"Vedr. din forespørgsel","body":"Hej Anna"}
        """;

    @Test
    void replyToRequest_usesLoggedInEmployeeId() throws Exception {
        mockMvc.perform(post("/api/employee/requests/1/reply")
                        .with(user(new EmployeeUserDetails(3L, "david", "pw")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(REPLY_JSON))
                .andExpect(status().isNoContent());

        verify(requestService).replyToRequest(1L, new ReplyDTO("Vedr. din forespørgsel", "Hej Anna"), 3L);
    }

    // Man må ikke kunne udgive sig for en anden medarbejder ved at sende et id med
    @Test
    void replyToRequest_ignoresEmployeeIdParameter() throws Exception {
        mockMvc.perform(post("/api/employee/requests/1/reply").param("employeeId", "99")
                        .with(user(new EmployeeUserDetails(3L, "david", "pw")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(REPLY_JSON))
                .andExpect(status().isNoContent());

        verify(requestService).replyToRequest(1L, new ReplyDTO("Vedr. din forespørgsel", "Hej Anna"), 3L);
    }

    @Test
    void replyToRequest_mailFails_returns502() throws Exception {
        doThrow(new MailDeliveryException("nede", null)).when(requestService).replyToRequest(eq(1L), any(), any());

        mockMvc.perform(post("/api/employee/requests/1/reply")
                        .with(user(new EmployeeUserDetails(3L, "david", "pw")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(REPLY_JSON))
                .andExpect(status().isBadGateway());
    }

    @Test
    void replyToRequest_invalid_returns400WithFieldErrors() throws Exception {
        doThrow(new InvalidRequestException(Map.of("body", "This field is required")))
                .when(requestService).replyToRequest(eq(1L), any(), any());

        mockMvc.perform(post("/api/employee/requests/1/reply")
                        .with(user(new EmployeeUserDetails(3L, "david", "pw")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(REPLY_JSON))
                .andExpect(status().isBadRequest());
    }

    @Test
    void previewReply_returnsHtml() throws Exception {
        when(requestService.previewReply(eq(1L), any()))
                .thenReturn(new ReplyPreviewDTO("SKJ <noreply@x.dk>", "anna@mail.dk", "Emne", "<html>mail</html>"));

        mockMvc.perform(post("/api/employee/requests/1/reply/preview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(REPLY_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.to").value("anna@mail.dk"))
                .andExpect(jsonPath("$.html").value("<html>mail</html>"));
    }

    // ---- Intern note ----

    @Test
    void updateNote_returns204() throws Exception {
        mockMvc.perform(patch("/api/employee/requests/1/note")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"note":"Ring før kl. 16"}
                                """))
                .andExpect(status().isNoContent());

        verify(requestService).updateNote(1L, new NoteDTO("Ring før kl. 16"));
    }

    @Test
    void updateNote_unknownId_returns404() throws Exception {
        doThrow(new RequestNotFoundException(99L)).when(requestService).updateNote(eq(99L), any());

        mockMvc.perform(patch("/api/employee/requests/99/note")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"x\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateArchivedNote_returns204() throws Exception {
        mockMvc.perform(patch("/api/employee/archived-requests/141/note")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"Kunden har betalt\"}"))
                .andExpect(status().isNoContent());

        verify(archivedRequestService).updateNote(141L, new NoteDTO("Kunden har betalt"));
    }

    @Test
    void updateArchivedNote_unknownId_returns404() throws Exception {
        doThrow(new RequestNotFoundException(999L)).when(archivedRequestService).updateNote(eq(999L), any());

        mockMvc.perform(patch("/api/employee/archived-requests/999/note")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"x\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateNote_tooLong_returns400() throws Exception {
        doThrow(new InvalidRequestException(Map.of("note", "Must be at most 5000 characters")))
                .when(requestService).updateNote(eq(1L), any());

        mockMvc.perform(patch("/api/employee/requests/1/note")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"x\"}"))
                .andExpect(status().isBadRequest());
    }
}
