package com.banditdev.website.exception;

public class InvalidPeriodException extends RuntimeException {

    public InvalidPeriodException(int days) {
        super("days skal være 7, 14 eller 31 (fik " + days + ")");
    }
}
