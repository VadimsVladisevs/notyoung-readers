package org.readersclub.exception;

public class StaleBookException extends RuntimeException {
    public StaleBookException() {
        super("The book was changed after it was loaded. Reload it and edit again");
    }
}
