package com.banditdev.website.repository;

import com.banditdev.website.model.Employee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    // Til login: Spring Security slår medarbejderen op på brugernavnet
    Optional<Employee> findByEmployeeUsername(String employeeUsername);

    // Til påmindelsesmail: logget ind før cutoff og ikke allerede mindet om det siden
    List<Employee> findByLastLoginAtBeforeAndLastReminderSentAtIsNull(LocalDateTime cutoff);
}
