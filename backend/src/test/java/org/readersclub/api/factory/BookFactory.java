package org.readersclub.api.factory;

import org.readersclub.model.Book;
import org.readersclub.model.BookStatus;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;

public class BookFactory {

    public static Book createDefaultBook(BookStatus status) {
        return createBook("title", "author", "wiki", "images/image.jpg", 5.0, status, "tag");
    }

    public static Book createBook(String title, String author, String wiki, String image,
                                  Double rating, BookStatus status, String tag) {
        return Book.builder()
                .title(title)
                .author(author)
                .wiki(wiki)
                .image(image)
                .rating(rating)
                .status(status)
                .tag(tag)
                .build();
    }

    /** A real, decodable JPEG; another {@code width} gives other bytes. */
    public static byte[] jpeg(int width) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            ImageIO.write(new BufferedImage(width, 30, BufferedImage.TYPE_INT_RGB), "jpeg", out);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return out.toByteArray();
    }
}
