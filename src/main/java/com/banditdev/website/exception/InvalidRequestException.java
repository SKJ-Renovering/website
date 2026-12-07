package com.banditdev.website.exception;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

// Kastes når input fra klienten er ugyldigt. Håndteres i GlobalExceptionHandler (400).
public class InvalidRequestException extends RuntimeException {
    private final Map<String, String> errors;

    public InvalidRequestException(Map<String, String> errors) {
        super("Invalid request");
        this.errors = Collections.unmodifiableMap(new LinkedHashMap<>(errors));
    }

    public Map<String, String> getErrors() {
        return errors;
    }
}
