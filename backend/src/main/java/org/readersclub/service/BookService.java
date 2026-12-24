package org.readersclub.service;

import lombok.RequiredArgsConstructor;
import org.readersclub.exception.BookNotFoundException;
import org.readersclub.exception.BookStatusNotFoundException;
import org.readersclub.exception.InvalidBookStateException;
import org.readersclub.exception.NoBooksFoundException;
import org.readersclub.exception.StaleBookException;
import org.readersclub.model.Book;
import org.readersclub.model.BookStatus;
import org.readersclub.model.dto.BookDto;
import org.readersclub.model.dto.CreateBookDto;
import org.readersclub.model.dto.FinishBookDto;
import org.readersclub.repository.BookRepository;
import org.readersclub.validator.BookValidator;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;

import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

@Service
@RequiredArgsConstructor
public class BookService {

    private final BookRepository bookRepository;
    private final BookValidator bookValidator;
    private final CoverService coverService;
    private final MongoTemplate mongoTemplate;

    public List<Book> getAllBooks() {
        return bookRepository.findAll();
    }

    //    public List<Book> getBooksByStatus(BookStatus status) {
    public List<Book> getBooksByStatus(String status) {
        if (!bookValidator.isValidBookStatus(status)) {
            throw new BookStatusNotFoundException(status);
        }

        return bookRepository.findByStatus(status);
    }

    public Book getBookById(String id) {
        return bookRepository.findById(id).orElseThrow(
                () -> new BookNotFoundException(id)
        );
    }

    public void deleteBookById(String id) {
        // The removed document names the cover, even if an upload replaced it a moment ago
        Book removed = mongoTemplate.findAndRemove(byId(id), Book.class);
        if (removed == null) {
            throw new BookNotFoundException(id);
        }
        coverService.deleteCover(removed);
    }

    public Book createAndSave(CreateBookDto bookDto) {
        return bookRepository.save(Book.builder()
                .title(bookDto.title().strip())
                .author(bookDto.author().strip())
                .tag(bookDto.tag().strip())
                .status(BookStatus.NEW)
                .wiki(bookDto.wiki().strip())
                .build());
    }

    /** Saves the edit only if the book is still the version the editor loaded ({@code updatedAt}). */
    public Book updateAndSave(String id, BookDto bookDto) {
        getBookById(id);
        Query loadedVersion = query(where("id").is(id).and("updatedAt").is(bookDto.updatedAt()));
        if (!mongoTemplate.exists(loadedVersion, Book.class)) {
            throw new StaleBookException();
        }
        if (BookStatus.PROGRESS.equals(bookDto.status())) {
            requireNoOtherBookInProgress(id);
        }

        Update edit = new Update()
                .set("title", bookDto.title().strip())
                .set("author", bookDto.author().strip())
                .set("wiki", bookDto.wiki().strip())
                .set("tag", bookDto.tag().strip())
                .set("status", bookDto.status().getValue());
        if (BookStatus.FINISHED.equals(bookDto.status())) {
            edit.set("rating", bookDto.rating());
        } else {
            edit.unset("rating");
        }
        return modify(loadedVersion, edit).orElseThrow(StaleBookException::new);
    }

    public Book finishAndSave(String id, FinishBookDto bookDto) {
        return moveFrom(BookStatus.PROGRESS, id, new Update()
                .set("status", BookStatus.FINISHED.getValue())
                .set("rating", bookDto.rating()));
    }

    public Book startAndSave(String id) {
        Book book = getBookById(id);
        if (BookStatus.NEW.equals(book.getStatus())) {
            requireNoOtherBookInProgress(id);
        }
        return moveFrom(BookStatus.NEW, id, new Update().set("status", BookStatus.PROGRESS.getValue()));
    }

    private Book moveFrom(BookStatus expected, String id, Update update) {
        return modify(query(where("id").is(id).and("status").is(expected.getValue())), update)
                .orElseThrow(() -> new InvalidBookStateException("Book must have status '%s'. Current status: '%s'"
                        .formatted(expected, getBookById(id).getStatus())));
    }

    /** Changes only the given fields, in one atomic step, so a write that runs at the same time isn't undone. */
    private Optional<Book> modify(Query query, Update update) {
        try {
            return Optional.ofNullable(mongoTemplate.findAndModify(query, update.currentDate("updatedAt"),
                    FindAndModifyOptions.options().returnNew(true), Book.class));
        } catch (DuplicateKeyException ex) {
            // The unique index from BookIndexes: another request started a book after the check
            throw anotherBookInProgress();
        }
    }

    private void requireNoOtherBookInProgress(String id) {
        if (bookRepository.findByStatus(BookStatus.PROGRESS.getValue()).stream()
                .anyMatch(other -> !other.getId().equals(id))) {
            throw anotherBookInProgress();
        }
    }

    private static InvalidBookStateException anotherBookInProgress() {
        return new InvalidBookStateException("Another book is already in progress");
    }

    private static Query byId(String id) {
        return query(where("id").is(id));
    }

    public Book getRandomBook(List<String> bookIds) {
        if (CollectionUtils.isEmpty(bookIds)) {
            return pickRandom(bookRepository.findByStatus(BookStatus.NEW.getValue()));
        }

        return getBookById(pickRandom(bookIds));
    }

    private static <T> T pickRandom(List<T> list) {
        if (list.isEmpty()) {
            throw new NoBooksFoundException();
        }

        return list.get(ThreadLocalRandom.current().nextInt(list.size()));
    }

    public Map<String, Integer> getStatistics() {
        Map<String, Integer> map = new HashMap<>();
        for (Book book : bookRepository.findAll()) {
            map.merge(book.getTag(), BookStatus.NEW.equals(book.getStatus()) ? 0 : 1, Integer::sum);
        }

        return map.entrySet()
                .stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        Map.Entry::getValue,
                        (oldValue, _) -> oldValue, LinkedHashMap::new)
                );
    }
}
