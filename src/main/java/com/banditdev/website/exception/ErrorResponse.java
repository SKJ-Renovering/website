package com.banditdev.website.exception;

import java.util.Map;

// Det JSON-svar klienten får ved fejl. errors er kun med ved valideringsfejl.
public record ErrorResponse(int status, String message, Map<String, String> errors) {

    public ErrorResponse(int status, String message) {
        this(status, message, null);
    }
}
