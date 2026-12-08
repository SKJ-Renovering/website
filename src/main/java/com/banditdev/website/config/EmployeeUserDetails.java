package com.banditdev.website.config;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

// Den indloggede medarbejder, som Spring Security holder på.
// Gemmer også employeeId, så controllere og successHandler kan se hvem der er logget ind.
public class EmployeeUserDetails implements UserDetails {

    private final Long employeeId;
    private final String username;
    private final String password;

    public EmployeeUserDetails(Long employeeId, String username, String password) {
        this.employeeId = employeeId;
        this.username = username;
        this.password = password;
    }

    public Long getEmployeeId() {
        return employeeId;
    }

    // Ingen roller - alle medarbejdere har samme adgang
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of();
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return username;
    }
}
