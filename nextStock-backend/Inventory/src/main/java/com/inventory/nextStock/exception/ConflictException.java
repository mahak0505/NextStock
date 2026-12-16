package com.inventory.nextStock.exception;

/**
 * Thrown when an operation conflicts with current resource state (HTTP 409).
 */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
