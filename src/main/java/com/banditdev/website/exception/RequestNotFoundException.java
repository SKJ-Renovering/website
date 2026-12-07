package com.banditdev.website.exception;

// Håndteres i GlobalExceptionHandler (404).
public class RequestNotFoundException extends RuntimeException {

    public RequestNotFoundException(Long id) {
        super("Request " + id + " not found");
    }
}
