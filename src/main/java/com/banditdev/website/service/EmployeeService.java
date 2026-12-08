package com.banditdev.website.service;

import com.banditdev.website.config.EmployeeUserDetails;
import com.banditdev.website.model.Employee;
import com.banditdev.website.repository.EmployeeRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

// Implementerer UserDetailsService, så Spring Security bruger denne klasse til at hente medarbejderen ved login.
@Service
public class EmployeeService implements UserDetailsService {

    private final EmployeeRepository employeeRepository;

    public EmployeeService(EmployeeRepository employeeRepository) {
        this.employeeRepository = employeeRepository;
    }

    // Kaldes af Spring Security ved login. Spring sammenligner selv den indtastede adgangskode
    // med den gemte (via PasswordEncoder i SecurityConfig).
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Employee employee = employeeRepository.findByEmployeeUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("Ukendt brugernavn: " + username));

        return new EmployeeUserDetails(employee.getEmployeeId(),
                employee.getEmployeeUsername(),
                employee.getEmployeePassword());
    }

    // Kaldes efter et vellykket login (successHandler i SecurityConfig).
    // Nulstiller påmindelsen, så en ny kan sendes hvis medarbejderen igen er væk i 24 timer.
    @Transactional
    public void registerLogin(Long employeeId) {
        employeeRepository.findById(employeeId).ifPresent(employee -> {
            employee.setLastLoginAt(LocalDateTime.now());
            employee.setLastReminderSentAt(null);
        });
    }
}
