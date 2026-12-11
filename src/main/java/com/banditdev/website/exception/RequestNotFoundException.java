package com.banditdev.website.exception;

public class RequestNotFoundException extends RuntimeException {

    public RequestNotFoundException(Long id) {
        super("Request " + id + " not found");
    }
}
