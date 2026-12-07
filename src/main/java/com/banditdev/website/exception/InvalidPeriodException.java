package com.banditdev.website.exception;

// Kastes når overblikket bedes om en periode der ikke er tilladt. Håndteres i GlobalExceptionHandler (400).
public class InvalidPeriodException extends RuntimeException {

    public InvalidPeriodException(int days) {
        super("days skal være 7, 14 eller 31 (fik " + days + ")");
    }
}
