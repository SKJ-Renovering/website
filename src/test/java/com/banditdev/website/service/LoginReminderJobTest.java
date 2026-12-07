package com.banditdev.website.service;

import com.banditdev.website.model.Employee;
import com.banditdev.website.model.Request;
import com.banditdev.website.repository.EmployeeRepository;
import com.banditdev.website.repository.RequestRepository;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

// Kører jobbet mod H2. MailService er mocket, så der sendes ingen rigtig mail.
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class LoginReminderJobTest {

    @Autowired
    private LoginReminderJob job;

    @Autowired
    private EmployeeService employeeService;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private RequestRepository requestRepository;

    @MockitoBean
    private MailService mailService;

    private Employee employee(String username, LocalDateTime lastLogin) {
        Employee e = new Employee(username, "pw", "Anna", "Hansen", "12345678", username + "@mail.dk");
        e.setLastLoginAt(lastLogin);
        return employeeRepository.save(e);
    }

    private void request(boolean read, LocalDateTime received) {
        Request r = new Request("Body", "Kunde", "Jensen", "kunde@mail.dk", "87654321");
        r.setIsRead(read);
        r.setDateTimeReceived(received);
        requestRepository.save(r);
    }

    @Test
    void sendsReminder_whenAwayOver24HoursAndUnreadRequests() {
        Employee e = employee("anna", LocalDateTime.now().minusHours(25));
        request(false, LocalDateTime.now().minusHours(1));
        request(false, LocalDateTime.now().minusHours(2));

        job.sendReminders();

        verify(mailService).sendLoginReminder(any(Employee.class), eq(2L));
        assertThat(employeeRepository.findById(e.getEmployeeId()).orElseThrow().getLastReminderSentAt()).isNotNull();
    }

    @Test
    void noReminder_whenLoggedInWithin24Hours() {
        employee("anna", LocalDateTime.now().minusHours(23));
        request(false, LocalDateTime.now().minusHours(1));

        job.sendReminders();

        verifyNoInteractions(mailService);
    }
}
