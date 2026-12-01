package com.banditdev.website.controller;

import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.exception.InvalidRequestException;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.model.Request;
import com.banditdev.website.service.RequestService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

// Tester kun web-laget, og RequestService bliver mocket.
@WebMvcTest(EmployeeController.class)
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

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private RequestService requestService;

    @Test
    void getRequests_returnsJsonWithCorrectInformation() throws Exception {
        Request r = new Request("Body", "Anna", "Hansen", "anna@mail.dk", "12345678");
        r.setDateTimeReceived(LocalDateTime.of(2026, 11, 26, 10, 0));
        when(requestService.getRequestsByIsRepliedFalseOrderByDateTimeReceivedDesc()).thenReturn(List.of(r));

        mockMvc.perform(get("/api/employee/requests"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].customerFirstName").value("Anna"))
                .andExpect(jsonPath("$[0].customerLastName").value("Hansen"))
                .andExpect(jsonPath("$[0].customerEmail").value("anna@mail.dk"))
                .andExpect(jsonPath("$[0].customerPhoneNumber").value("12345678"))
                .andExpect(jsonPath("$[0].dateTimeReceived").value("2026-11-26T10:00:00"))
                .andExpect(jsonPath("$[0].isReplied").value(false));

        verify(requestService).getRequestsByIsRepliedFalseOrderByDateTimeReceivedDesc();
    }

    @Test
    void getRequests_returnsEmptyJson() throws Exception {
        when(requestService.getRequestsByIsRepliedFalseOrderByDateTimeReceivedDesc()).thenReturn(List.of());

        mockMvc.perform(get("/api/employee/requests"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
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
}
