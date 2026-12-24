package org.readersclub.exception;

public class InvalidCoverException extends RuntimeException {
    public InvalidCoverException() {
        super("The cover must be a complete JPEG file of at most 12 megapixels");
    }
}
