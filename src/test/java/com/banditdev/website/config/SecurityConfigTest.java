package com.banditdev.website.config;

import com.banditdev.website.controller.RoutingController;
import com.banditdev.website.service.EmployeeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;

// Tester login-flowet: Spring Security + vores successHandler. EmployeeService er mocket.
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
                .andExpect(redirectedUrl("/dashboard"));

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
}
