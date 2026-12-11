package com.banditdev.website.config;

import com.banditdev.website.service.EmployeeService;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, EmployeeService employeeService) throws Exception {
        http
                // Kun dashboardet og medarbejder-API'et kræver login. Resten (forsiden, /frontend/**,
                // POST /api/requests fra kontaktformularen) er offentligt.
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/dashboard", "/dashboard/**", "/api/employee/**").authenticated()
                        .anyRequest().permitAll())
                // Login slår medarbejderen op via EmployeeService.loadUserByUsername
                .userDetailsService(employeeService)
                // Vores egen login-side (frontend/javascript/views/login.js) på GET /login.
                // Formularen POST'er til /login, som Spring Security selv håndterer.
                // Forkert login sendes til /login?error.
                .formLogin(form -> form
                        .loginPage("/login")
                        // Efter login: gem tidspunktet (til påmindelsesmailen) og send videre til oversigten
                        .successHandler((request, response, authentication) -> {
                            EmployeeUserDetails employee = (EmployeeUserDetails) authentication.getPrincipal();
                            employeeService.registerLogin(employee.getEmployeeId());
                            response.sendRedirect("/dashboard/oversigt");
                        })
                        .permitAll())
                // Log ud ("Log ud" i dashboard-skinnen POST'er til /logout): sessionen smides væk på serveren,
                // login glemmes og session-cookien slettes i browseren. Bagefter kræver dashboardet login igen.
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .invalidateHttpSession(true)
                        .clearAuthentication(true)
                        .deleteCookies("JSESSIONID")
                        .logoutSuccessUrl("/login?logout"))
                // CSRF-beskyttelse er slået fra for at holde det simpelt (skoleprojekt),
                // så frontend'en ikke skal sende et CSRF-token med på POST/PATCH/DELETE.
                .csrf(csrf -> csrf.disable());

        return http.build();
    }

    // Læser præfikset på den gemte adgangskode: {noop}123 (klartekst, kun testdata) eller {bcrypt}$2a$...
    @Bean
    public PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }
}
