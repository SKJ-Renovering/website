package com.banditdev.website.service;

import com.banditdev.website.model.Employee;
import com.banditdev.website.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;

    public EmployeeService(EmployeeRepository employeeRepository) {
        this.employeeRepository = employeeRepository;
    }

    // TODO: Kaldes fra login-flowet (fx en AuthenticationSuccessHandler), når Spring Security er med.
    // Nulstiller påmindelsen, så en ny kan sendes hvis medarbejderen igen er væk i 24 timer.
    @Transactional
    public void registerLogin(Long employeeId) {
        employeeRepository.findById(employeeId).ifPresent(employee -> {
            employee.setLastLoginAt(LocalDateTime.now());
            employee.setLastReminderSentAt(null);
        });
    }
}
