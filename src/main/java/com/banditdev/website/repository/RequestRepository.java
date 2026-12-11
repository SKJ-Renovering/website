package com.banditdev.website.repository;

import com.banditdev.website.model.Request;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

// En forespørgsel ligger kun i requests, indtil den er besvaret. Så flyttes den til archived_requests.
// Alt i denne tabel er derfor ubesvaret.
public interface RequestRepository extends JpaRepository<Request, Long> {

    // Indbakken, nyeste først
    List<Request> findAllByOrderByDateTimeReceivedDesc();

    // Til oversigten: ulæste / læste, ældste først
    List<Request> findByIsReadFalseOrderByDateTimeReceivedAsc();

    List<Request> findByIsReadTrueOrderByDateTimeReceivedAsc();

    // Til oversigten: modtaget fra og med since
    List<Request> findByDateTimeReceivedGreaterThanEqual(LocalDateTime since);

    // Antal ulæste (alle forespørgsler i alt er count())
    long countByIsReadFalse();

    // Til påmindelsesmail: ulæste henvendelser modtaget efter medarbejderens sidste login
    long countByIsReadFalseAndDateTimeReceivedAfter(LocalDateTime since);
}
