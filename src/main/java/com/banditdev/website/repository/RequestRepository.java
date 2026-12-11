package com.banditdev.website.repository;

import com.banditdev.website.model.Request;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

// Besvarede forespørgsler flyttes til archived_requests, så alt i denne tabel er ubesvaret
public interface RequestRepository extends JpaRepository<Request, Long> {

    List<Request> findAllByOrderByDateTimeReceivedDesc();

    List<Request> findByIsReadFalseOrderByDateTimeReceivedAsc();

    List<Request> findByIsReadTrueOrderByDateTimeReceivedAsc();

    List<Request> findByDateTimeReceivedGreaterThanEqual(LocalDateTime since);

    long countByIsReadFalse();

    long countByIsReadFalseAndDateTimeReceivedAfter(LocalDateTime since);
}
