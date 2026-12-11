package com.banditdev.website.repository;

import com.banditdev.website.model.Employee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    Optional<Employee> findByEmployeeUsername(String employeeUsername);

    List<Employee> findByLastLoginAtBeforeAndLastReminderSentAtIsNull(LocalDateTime cutoff);
}
