package com.banditdev.website.exception;

// Håndteres i GlobalExceptionHandler (404).
public class EmployeeNotFoundException extends RuntimeException {

    public EmployeeNotFoundException(Long id) {
        super("Employee " + id + " not found");
    }
}
