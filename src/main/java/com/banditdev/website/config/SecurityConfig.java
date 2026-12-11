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
                // Kun dashboardet og medarbejder-API'et kræver login. Resten, også kontaktformularens POST, er offentligt.
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/dashboard", "/dashboard/**", "/api/employee/**").authenticated()
                        .anyRequest().permitAll())
                .userDetailsService(employeeService)
                // Egen login-side (views/login.js). Selve POST /login håndteres af Spring Security.
                .formLogin(form -> form
                        .loginPage("/login")
                        // Login-tidspunktet bruges af LoginReminderJob
                        .successHandler((request, response, authentication) -> {
                            EmployeeUserDetails employee = (EmployeeUserDetails) authentication.getPrincipal();
                            employeeService.registerLogin(employee.getEmployeeId());
                            response.sendRedirect("/dashboard/oversigt");
                        })
                        .permitAll())
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .invalidateHttpSession(true)
                        .clearAuthentication(true)
                        .deleteCookies("JSESSIONID")
                        .logoutSuccessUrl("/login?logout"))
                // CSRF er slået fra for at holde projektet simpelt, så frontend'en ikke skal sende et token med
                .csrf(csrf -> csrf.disable());

        return http.build();
    }

    // Vælger algoritme ud fra præfikset på den gemte adgangskode, fx {bcrypt}$2a$... eller {noop} til testdata
    @Bean
    public PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }
}
