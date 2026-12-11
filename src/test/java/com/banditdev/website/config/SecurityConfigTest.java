package com.banditdev.website.config;

import com.banditdev.website.controller.RoutingController;
import com.banditdev.website.service.EmployeeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.logout;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.authenticated;
import static org.springframework.security.test.web.servlet.response.SecurityMockMvcResultMatchers.unauthenticated;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrlPattern;

@WebMvcTest(RoutingController.class)
@Import(SecurityConfig.class)
class SecurityConfigTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private EmployeeService employeeService;

    @Test
    void login_correctPassword_registersLoginAndRedirectsToDashboard() throws Exception {
        when(employeeService.loadUserByUsername("test"))
                .thenReturn(new EmployeeUserDetails(1L, "test", "{noop}123"));

        mockMvc.perform(formLogin().user("test").password("123"))
                .andExpect(redirectedUrl("/dashboard/oversigt"));

        verify(employeeService).registerLogin(1L);
    }

    @Test
    void login_wrongPassword_doesNotRegisterLogin() throws Exception {
        when(employeeService.loadUserByUsername("test"))
                .thenReturn(new EmployeeUserDetails(1L, "test", "{noop}123"));

        mockMvc.perform(formLogin().user("test").password("forkert"))
                .andExpect(redirectedUrl("/login?error"));

        verify(employeeService, never()).registerLogin(any());
    }

    @Test
    void logout_redirectsToLoginWithMessage() throws Exception {
        mockMvc.perform(logout())
                .andExpect(redirectedUrl("/login?logout"));
    }

    // Tjekker at sessionen faktisk er ugyldig bagefter, ikke kun at log ud-siden vises
    @Test
    void logout_endsSession_soDashboardAndApiRequireLoginAgain() throws Exception {
        when(employeeService.loadUserByUsername("test"))
                .thenReturn(new EmployeeUserDetails(1L, "test", "{noop}123"));

        MockHttpSession session = (MockHttpSession) mockMvc.perform(formLogin().user("test").password("123"))
                .andExpect(authenticated())
                .andReturn().getRequest().getSession();

        mockMvc.perform(get("/dashboard").session(session))
                .andExpect(forwardedUrl("/frontend/index.html"));

        mockMvc.perform(post("/logout").session(session))
                .andExpect(redirectedUrl("/login?logout"))
                .andExpect(unauthenticated())
                .andExpect(cookie().maxAge("JSESSIONID", 0));

        assertTrue(session.isInvalid(), "Sessionen skal være smidt væk efter log ud");

        mockMvc.perform(get("/dashboard").session(session))
                .andExpect(unauthenticated())
                .andExpect(redirectedUrlPattern("**/login"));
        mockMvc.perform(get("/api/employee/requests").session(session))
                .andExpect(redirectedUrlPattern("**/login"));
    }
}
