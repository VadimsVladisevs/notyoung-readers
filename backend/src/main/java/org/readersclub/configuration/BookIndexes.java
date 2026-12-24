package org.readersclub.configuration;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.readersclub.model.Book;
import org.readersclub.model.BookStatus;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.index.PartialIndexFilter;
import org.springframework.stereotype.Component;

import static org.springframework.data.mongodb.core.query.Criteria.where;

/** At most one book in progress, enforced by MongoDB. A runner, so the image's AOT training run needs no database. */
@Slf4j
@Component
@RequiredArgsConstructor
class BookIndexes implements ApplicationRunner {

    static final String ONE_IN_PROGRESS = "one_book_in_progress";

    private final MongoTemplate mongoTemplate;

    @Override
    public void run(ApplicationArguments args) {
        try {
            mongoTemplate.indexOps(Book.class).createIndex(new Index("status", Sort.Direction.ASC)
                    .named(ONE_IN_PROGRESS)
                    .unique()
                    .partial(PartialIndexFilter.of(where("status").is(BookStatus.PROGRESS.getValue()))));
        } catch (DataAccessException ex) {
            // Existing duplicates must not take the site down; BookService still checks, but not against races
            log.error("Can't create index '{}'. Leave at most one book in progress and restart", ONE_IN_PROGRESS, ex);
        }
    }
}
