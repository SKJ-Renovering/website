package com.banditdev.website.exception;

import java.util.Map;

// errors er kun udfyldt ved valideringsfejl og viser, hvilke felter der er forkerte
public record ErrorResponse(int status, String message, Map<String, String> errors) {

    public ErrorResponse(int status, String message) {
        this(status, message, null);
    }
}
