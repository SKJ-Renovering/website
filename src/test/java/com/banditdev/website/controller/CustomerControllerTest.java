package com.banditdev.website.controller;

import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.DTO.RequestResponseDTO;
import com.banditdev.website.exception.InvalidRequestException;
import com.banditdev.website.service.RequestService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import com.banditdev.website.config.SecurityConfig;
import com.banditdev.website.service.EmployeeService;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CustomerController.class)
@Import(SecurityConfig.class)
class CustomerControllerTest {

    private static final String VALID_JSON = """
            {
              "customerFirstName": "Anna",
              "customerLastName": "Hansen",
              "customerEmail": "anna@mail.dk",
              "customerPhoneNumber": "12345678",
              "requestBody": "New terrace"
            }
            """;

    @Autowired
    private MockMvc mockMvc;

    // SecurityConfig skal bruge EmployeeService (login)
    @MockitoBean
    private EmployeeService employeeService;

    @MockitoBean
    private RequestService requestService;

    @Test
    void createRequest_validBody_returns201() throws Exception {
        when(requestService.createRequest(any()))
                .thenReturn(new RequestResponseDTO(1L, LocalDateTime.of(2026, 11, 26, 10, 0)));

        mockMvc.perform(post("/api/requests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_JSON))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.requestId").value(1))
                .andExpect(jsonPath("$.dateTimeReceived").value("2026-11-26T10:00:00"));
    }

    @Test
    void createRequest_invalidInput_returns400() throws Exception {
        when(requestService.createRequest(any()))
                .thenThrow(new InvalidRequestException(Map.of("customerEmail", "Please enter a valid email address")));

        mockMvc.perform(post("/api/requests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(VALID_JSON))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createRequest_extraFieldsIgnored() throws Exception {
        String jsonWithExtraField = """
                {
                  "customerFirstName": "Anna",
                  "customerLastName": "Hansen",
                  "customerEmail": "anna@mail.dk",
                  "customerPhoneNumber": "12345678",
                  "requestBody": "New terrace",
                  "isReplied": true
                }
                """;
        when(requestService.createRequest(any()))
                .thenReturn(new RequestResponseDTO(1L, LocalDateTime.of(2026, 11, 26, 10, 0)));

        mockMvc.perform(post("/api/requests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonWithExtraField))
                .andExpect(status().isCreated());

        verify(requestService).createRequest(
                new RequestDTO("Anna", "Hansen", "anna@mail.dk", "12345678", "New terrace"));
    }
}