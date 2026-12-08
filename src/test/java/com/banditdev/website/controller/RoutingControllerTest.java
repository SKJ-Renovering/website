package com.banditdev.website.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import com.banditdev.website.config.SecurityConfig;
import com.banditdev.website.service.EmployeeService;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({RoutingController.class})
@Import(SecurityConfig.class)
class RoutingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    // SecurityConfig skal bruge EmployeeService (login)
    @MockitoBean
    private EmployeeService employeeService;

    @Test
    void rootAddress_forwardsToIndexHtml() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/frontend/index.html"));
    }

    @Test
    void projectsPage_forwardsToIndexHtml() throws Exception {
        mockMvc.perform(get("/projekter"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/frontend/index.html"));
    }

    @Test
    void loginPage_notLoggedIn_forwardsToIndexHtml() throws Exception {
        // Vores egen login-side skal kunne ses uden login (ikke Springs indbyggede)
        mockMvc.perform(get("/login"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/frontend/index.html"));
    }

    @Test
    void dashboard_notLoggedIn_redirectsToLogin() throws Exception {
        // En browser beder om HTML - så sender Spring den videre til login-siden
        mockMvc.perform(get("/dashboard").accept(MediaType.TEXT_HTML))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login"));
    }

    @Test
    @WithMockUser
    void archivePage_forwardsToIndexHtml() throws Exception {
        mockMvc.perform(get("/dashboard/arkiv"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/frontend/index.html"));
    }

    @Test
    @WithMockUser
    void overviewPage_forwardsToIndexHtml() throws Exception {
        mockMvc.perform(get("/dashboard/oversigt"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/frontend/index.html"));
    }
}
