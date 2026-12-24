package org.readersclub.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.readersclub.exception.BookNotFoundException;
import org.readersclub.exception.InvalidCoverException;
import org.readersclub.model.Book;
import org.readersclub.repository.BookRepository;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.data.mongodb.gridfs.GridFsResource;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

/**
 * Covers live in GridFS under their file name. A book's {@code image} is {@code images/<file name>},
 * which is also the URL the cover is served at.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CoverService {

    // Same as spring.servlet.multipart.max-file-size, which already rejects bigger uploads before they get here
    public static final long MAX_BYTES = 2L * 1024 * 1024;
    // The browser sends covers 600 px wide; this only bounds the memory a hand-made file can take on a 512 MB server
    static final long MAX_PIXELS = 12_000_000;
    private static final String PREFIX = "images/";

    private final GridFsTemplate gridFsTemplate;
    private final BookRepository bookRepository;
    private final MongoTemplate mongoTemplate;

    public Optional<GridFsResource> find(String filename) {
        GridFsResource cover = gridFsTemplate.getResource(filename);
        return cover.exists() ? Optional.of(cover) : Optional.empty();
    }

    /**
     * Stores the cover under a new name, then points the book at it, then deletes the previous cover: whatever
     * fails, the book keeps a cover that exists.
     */
    public void upload(Book book, MultipartFile file) {
        if (file.getSize() > MAX_BYTES) {
            throw new MaxUploadSizeExceededException(MAX_BYTES);
        }
        byte[] bytes = readBytes(file);
        if (!MediaType.IMAGE_JPEG_VALUE.equals(file.getContentType()) || !isCompleteJpeg(bytes)) {
            throw new InvalidCoverException();
        }

        String name = CoverNames.unique(book.getAuthor(), book.getTitle());
        gridFsTemplate.store(new ByteArrayInputStream(bytes), name, MediaType.IMAGE_JPEG_VALUE);
        // If this throws, the new file stays: the update may still have reached the database
        Book before = mongoTemplate.findAndModify(query(where("id").is(book.getId())),
                new Update().set("image", PREFIX + name).currentDate("updatedAt"), Book.class);
        if (before == null) {
            deleteFile(name);
            throw new BookNotFoundException(book.getId());
        }
        deleteCover(before);
    }

    /**
     * Deletes the cover file of a book that no longer uses it, unless another book points at the same file.
     * A failure only leaves an unused file behind, so it's logged and the request still succeeds.
     */
    public void deleteCover(Book book) {
        String image = book.getImage();
        if (image == null || !image.startsWith(PREFIX)) {
            return;
        }
        try {
            if (!bookRepository.existsByImageAndIdNot(image, book.getId())) {
                deleteFile(image.substring(PREFIX.length()));
            }
        } catch (RuntimeException ex) {
            log.warn("Can't delete unused cover {}", image, ex);
        }
    }

    private void deleteFile(String filename) {
        gridFsTemplate.delete(query(where("filename").is(filename)));
    }

    /** Decodes the image: the size is checked from the header first, and any decoder warning (cut off, corrupt) fails. */
    private static boolean isCompleteJpeg(byte[] bytes) {
        ImageReader reader = ImageIO.getImageReadersByFormatName("jpeg").next();
        AtomicBoolean damaged = new AtomicBoolean();
        reader.addIIOReadWarningListener((_, _) -> damaged.set(true));
        try {
            reader.setInput(new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes)), true, true);
            if ((long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS) {
                return false;
            }
            // Every 8th pixel is enough to run the decoder over the whole file without holding the whole image
            ImageReadParam param = reader.getDefaultReadParam();
            param.setSourceSubsampling(8, 8, 0, 0);
            // The raster, not the image: ImageIO can't convert CMYK colours, but browsers show them
            reader.readRaster(0, param);
            return !damaged.get();
        } catch (IOException | RuntimeException ex) {
            return false;
        } finally {
            reader.dispose();
        }
    }

    private static byte[] readBytes(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
