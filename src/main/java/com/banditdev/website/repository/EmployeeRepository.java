package com.banditdev.website.repository;

import com.banditdev.website.model.Employee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    // Til påmindelsesmail: logget ind før cutoff og ikke allerede mindet om det siden
    List<Employee> findByLastLoginAtBeforeAndLastReminderSentAtIsNull(LocalDateTime cutoff);
}
