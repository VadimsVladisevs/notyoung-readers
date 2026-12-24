package org.readersclub.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.readersclub.exception.BookNotFoundException;
import org.readersclub.model.Book;
import org.readersclub.model.BookStatus;
import org.readersclub.repository.BookRepository;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

import java.io.InputStream;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.readersclub.api.factory.BookFactory.createDefaultBook;
import static org.readersclub.api.factory.BookFactory.jpeg;

/** Failures in the middle of an upload; the normal paths are in CoverControllerTests. */
@ExtendWith(MockitoExtension.class)
class CoverServiceTests {

    @Mock
    private GridFsTemplate gridFsTemplate;

    @Mock
    private BookRepository bookRepository;

    @Mock
    private MongoTemplate mongoTemplate;

    @InjectMocks
    private CoverService coverService;

    private final Book book = createDefaultBook(BookStatus.NEW);
    private final MockMultipartFile file = new MockMultipartFile("file", "c.jpg", MediaType.IMAGE_JPEG_VALUE, jpeg(20));

    @Test
    void aFailedStoreLeavesTheBookAndItsCoverAlone() {
        when(gridFsTemplate.store(any(InputStream.class), anyString(), anyString()))
                .thenThrow(new DataAccessResourceFailureException("down"));

        assertThrows(DataAccessResourceFailureException.class, () -> coverService.upload(book, file));

        verifyNoInteractions(mongoTemplate);
        verify(gridFsTemplate, never()).delete(any());
    }

    @Test
    void aFailedBookUpdateDeletesNoFile() {
        when(mongoTemplate.findAndModify(any(), any(), eq(Book.class)))
                .thenThrow(new DataAccessResourceFailureException("down"));

        assertThrows(DataAccessResourceFailureException.class, () -> coverService.upload(book, file));

        verify(gridFsTemplate, never()).delete(any());
    }

    @Test
    void aFailedCleanupDoesNotFailTheUpload() {
        when(mongoTemplate.findAndModify(any(), any(), eq(Book.class))).thenReturn(book);
        doThrow(new DataAccessResourceFailureException("down")).when(gridFsTemplate).delete(any());

        coverService.upload(book, file);

        verify(gridFsTemplate).delete(any());
    }

    @Test
    void removesTheNewFileWhenTheBookWasDeletedMeanwhile() {
        when(mongoTemplate.findAndModify(any(), any(), eq(Book.class))).thenReturn(null);

        assertThrows(BookNotFoundException.class, () -> coverService.upload(book, file));

        verify(gridFsTemplate).delete(any());
    }
}
