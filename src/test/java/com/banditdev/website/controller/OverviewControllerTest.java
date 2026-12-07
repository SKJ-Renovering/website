package com.banditdev.website.controller;

import com.banditdev.website.DTO.OverviewDTO;
import com.banditdev.website.service.OverviewService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Tester kun web-laget, OverviewService er mocket
@WebMvcTest(OverviewController.class)
class OverviewControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private OverviewService overviewService;

    private OverviewDTO empty(int days) {
        return new OverviewDTO(days, 0, 0, null, List.of(), List.of(), 0, List.of(), 0, 0, 0);
    }

    @Test
    void getOverview_defaultsToSevenDays() throws Exception {
        when(overviewService.getOverview(7)).thenReturn(empty(7));

        mockMvc.perform(get("/api/employee/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.days").value(7));
    }

    @Test
    void getOverview_passesDays() throws Exception {
        when(overviewService.getOverview(31)).thenReturn(empty(31));

        mockMvc.perform(get("/api/employee/overview").param("days", "31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.days").value(31));
    }

    @Test
    void getOverview_invalidDaysGives400() throws Exception {
        when(overviewService.getOverview(10)).thenThrow(new ResponseStatusException(HttpStatus.BAD_REQUEST));

        mockMvc.perform(get("/api/employee/overview").param("days", "10"))
                .andExpect(status().isBadRequest());
    }
}
