package com.banditdev.website.service;

import com.banditdev.website.model.Employee;
import com.banditdev.website.repository.EmployeeRepository;
import com.banditdev.website.repository.RequestRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

// Sender én påmindelse til medarbejdere, der ikke har været logget ind i 24 timer,
// hvis der er kommet ulæste henvendelser siden deres sidste login.
@Component
public class LoginReminderJob {

    private final EmployeeRepository employeeRepository;
    private final RequestRepository requestRepository;
    private final MailService mailService;

    public LoginReminderJob(EmployeeRepository employeeRepository, RequestRepository requestRepository,
                            MailService mailService) {
        this.employeeRepository = employeeRepository;
        this.requestRepository = requestRepository;
        this.mailService = mailService;
    }

    @Scheduled(cron = "0 0 * * * *") // hver hele time
    @Transactional
    public void sendReminders() {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(24);

        // Medarbejdere der aldrig har logget ind, kommer ikke med, da lastLoginAt er null
        for (Employee employee : employeeRepository.findByLastLoginAtBeforeAndLastReminderSentAtIsNull(cutoff)) {
            long unread = requestRepository.countByIsReadFalseAndDateTimeReceivedAfter(employee.getLastLoginAt());
            if (unread == 0) {
                continue;
            }
            mailService.sendLoginReminder(employee, unread);
            employee.setLastReminderSentAt(LocalDateTime.now());
        }
    }
}
