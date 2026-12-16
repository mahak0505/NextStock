package com.inventory.nextStock.exception;

/**
 * Thrown when a request violates business validation rules (HTTP 400).
 */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
