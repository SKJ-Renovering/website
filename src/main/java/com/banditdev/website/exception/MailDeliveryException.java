package com.banditdev.website.exception;

// Kastes når en mail ikke kunne sendes (fx ingen forbindelse til mailserveren).
// Håndteres i GlobalExceptionHandler (502), så frontend kan vise "Svaret blev ikke sendt".
public class MailDeliveryException extends RuntimeException {
    public MailDeliveryException(String message, Throwable cause) {
        super(message, cause);
    }
}
