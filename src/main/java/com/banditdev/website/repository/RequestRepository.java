package com.banditdev.website.repository;

import com.banditdev.website.model.Request;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface RequestRepository extends JpaRepository<Request, Long> {

    List<Request> findByIsRepliedFalseOrderByDateTimeReceivedDesc();

    // Til oversigten: ulæste / læste der ikke er besvaret og er modtaget før cutoff, ældste først
    List<Request> findByIsRepliedFalseAndIsReadFalseAndDateTimeReceivedBeforeOrderByDateTimeReceivedAsc(LocalDateTime cutoff);

    List<Request> findByIsRepliedFalseAndIsReadTrueAndDateTimeReceivedBeforeOrderByDateTimeReceivedAsc(LocalDateTime cutoff);

    // Til oversigten: modtaget fra og med since
    List<Request> findByDateTimeReceivedGreaterThanEqual(LocalDateTime since);

    long countByIsRepliedFalse();

    long countByIsRepliedFalseAndIsReadFalse();

    // Til påmindelsesmail: ulæste henvendelser modtaget efter medarbejderens sidste login
    long countByIsReadFalseAndDateTimeReceivedAfter(LocalDateTime since);
}
