package com.inventory.nextStock.exception;

/**
 * Thrown when a requested domain resource cannot be found (HTTP 404).
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
