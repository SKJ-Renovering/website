package com.banditdev.website.repository;

import com.banditdev.website.model.Request;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Kører mod en H2 database
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class RequestRepositoryTest {

    @Autowired
    private RequestRepository requestRepository;

    @Autowired
    private EntityManager entityManager;

    private Request save(String firstName, boolean replied, LocalDateTime received) {
        Request r = new Request("Body", firstName, "Hansen", firstName.toLowerCase() + "@mail.dk", "12345678");
        r.setIsReplied(replied);
        r.setDateTimeReceived(received);
        return requestRepository.save(r);
    }

    @Test
    void findUnreplied_excludesRepliedAndSortsNewestFirst() {
        LocalDateTime now = LocalDateTime.of(2026, 11, 26, 12, 0);
        save("Old", false, now.minusDays(2));
        save("Newest", false, now);
        save("Replied", true, now.plusDays(1));
        save("Middle", false, now.minusDays(1));

        List<Request> result = requestRepository.findByIsRepliedFalseOrderByDateTimeReceivedDesc();

        assertThat(result)
                .extracting(Request::getCustomerFirstName)
                .containsExactly("Newest", "Middle", "Old");
    }

    @Test
    void findUnreplied_returnsEmptyWhenAllReplied() {
        save("Replied", true, LocalDateTime.now());

        assertThat(requestRepository.findByIsRepliedFalseOrderByDateTimeReceivedDesc()).isEmpty();
    }

    @Test
    void save_storesAllFieldsAndDefaults() {
        LocalDateTime received = LocalDateTime.of(2026, 11, 26, 12, 0);
        Request request = new Request("Jeg kunne godt tænke mig en ny terrasse.",
                "Anna",
                "Hansen",
                "anna@mail.dk",
                "+45 12 34 56 78");
        request.setDateTimeReceived(received);

        Request saved = requestRepository.saveAndFlush(request);
        entityManager.clear();

        Request reloaded = requestRepository.findById(saved.getRequestId()).orElseThrow();
        assertThat(reloaded.getRequestId()).isNotNull();
        assertThat(reloaded.getRequestBody()).isEqualTo("Jeg kunne godt tænke mig en ny terrasse.");
        assertThat(reloaded.getCustomerFirstName()).isEqualTo("Anna");
        assertThat(reloaded.getCustomerLastName()).isEqualTo("Hansen");
        assertThat(reloaded.getCustomerEmail()).isEqualTo("anna@mail.dk");
        assertThat(reloaded.getCustomerPhoneNumber()).isEqualTo("+45 12 34 56 78");
        assertThat(reloaded.getDateTimeReceived()).isEqualTo(received);
        assertThat(reloaded.getIsRead()).isFalse();
        assertThat(reloaded.getLastReadByEmployeeId()).isNull();
        assertThat(reloaded.getDateTimeFirstRead()).isNull();
        assertThat(reloaded.getIsReplied()).isFalse();
    }

    // Æ, ø og å skal komme uændret tilbage, så indbakken kan søge og sortere på dem.
    // Kører mod H2: tester JPA-mappingen, ikke tegnsættet i MySQL.
    @Test
    void save_keepsDanishLetters() {
        Request request = new Request("Vi ønsker en tæt tagrende på udestuen.",
                "Søren",
                "Ærø-Åberg",
                "soren@mail.dk",
                null);

        Request saved = requestRepository.saveAndFlush(request);
        entityManager.clear();

        Request reloaded = requestRepository.findById(saved.getRequestId()).orElseThrow();
        assertThat(reloaded.getCustomerFirstName()).isEqualTo("Søren");
        assertThat(reloaded.getCustomerLastName()).isEqualTo("Ærø-Åberg");
        assertThat(reloaded.getRequestBody()).isEqualTo("Vi ønsker en tæt tagrende på udestuen.");
    }

    @Test
    void dateTimeFirstRead_isStoredAndNotOverwritten() {
        LocalDateTime firstRead = LocalDateTime.of(2026, 11, 26, 13, 0);
        Request request = new Request("Body", "Anna", "Hansen", "anna@mail.dk", "12345678");
        request.markFirstReadIfUnset(firstRead);
        Request saved = requestRepository.saveAndFlush(request);

        saved.markFirstReadIfUnset(firstRead.plusDays(2));
        requestRepository.saveAndFlush(saved);
        entityManager.clear();

        Request reloaded = requestRepository.findById(saved.getRequestId()).orElseThrow();
        assertThat(reloaded.getDateTimeFirstRead()).isEqualTo(firstRead);
    }

    @Test
    void lastReadByEmployeeId_isStored() {
        Request request = new Request("Body", "Anna", "Hansen", "anna@mail.dk", "12345678");
        request.setIsRead(true);
        request.setLastReadByEmployeeId(3L);
        Request saved = requestRepository.saveAndFlush(request);
        entityManager.clear();

        Request reloaded = requestRepository.findById(saved.getRequestId()).orElseThrow();
        assertThat(reloaded.getLastReadByEmployeeId()).isEqualTo(3L);
    }

    @Test
    void dateTimeReceived_isNotUpdatable() {
        LocalDateTime original = LocalDateTime.of(2026, 11, 26, 12, 0);
        Request request = new Request("Body",
                "Anna",
                "Hansen",
                "anna@mail.dk",
                "12345678");
        request.setDateTimeReceived(original);
        Request saved = requestRepository.saveAndFlush(request);

        saved.setDateTimeReceived(original.plusDays(5));
        requestRepository.saveAndFlush(saved);
        entityManager.clear();

        Request reloaded = requestRepository.findById(saved.getRequestId()).orElseThrow();
        assertThat(reloaded.getDateTimeReceived()).isEqualTo(original);
    }

    @Test
    void customerEmail_isRequired() {
        Request request = new Request("Body",
                "Anna",
                "Hansen",
                null,
                "12345678");

        assertThatThrownBy(() -> requestRepository.saveAndFlush(request))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void isRead_null_isRejectedByDatabase() {
        Request request = new Request("Body",
                "Anna",
                "Hansen",
                "anna@mail.dk",
                "12345678");
        request.setIsRead(null);

        assertThatThrownBy(() -> requestRepository.saveAndFlush(request))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void findUnreplied_includesReadButUnreplied() {
        Request request = new Request("Body",
                "Anna",
                "Hansen",
                "anna@mail.dk",
                "12345678");
        request.setIsRead(true);
        requestRepository.saveAndFlush(request);

        assertThat(requestRepository.findByIsRepliedFalseOrderByDateTimeReceivedDesc())
                .extracting(Request::getCustomerFirstName)
                .containsExactly("Anna");
    }
}
