package com.banditdev.website.repository;

import com.banditdev.website.model.ArchivedRequest;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

// Kører mod en H2 database
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class ArchivedRequestRepositoryTest {

    @Autowired
    private ArchivedRequestRepository archivedRequestRepository;

    @Autowired
    private EntityManager entityManager;

    // dateTimeFirstRead har updatable = false. Den gives med i konstruktøren og kommer derfor med i INSERT.
    // entityManager.clear() sørger for at værdien læses fra databasen og ikke fra Hibernates cache.
    @Test
    void dateTimeFirstRead_isSavedOnInsert() {
        LocalDateTime firstRead = LocalDateTime.of(2026, 11, 18, 10, 5);
        ArchivedRequest archived = new ArchivedRequest(2L, LocalDateTime.of(2026, 11, 20, 14, 40),
                LocalDateTime.of(2026, 11, 18, 9, 12), null, "anna@mail.dk", "Hansen", "Anna",
                "Ny terrasse", 87L, firstRead);

        Long id = archivedRequestRepository.saveAndFlush(archived).getRequestId();
        entityManager.clear();

        assertThat(archivedRequestRepository.findById(id).orElseThrow().getDateTimeFirstRead())
                .isEqualTo(firstRead);
    }

}
