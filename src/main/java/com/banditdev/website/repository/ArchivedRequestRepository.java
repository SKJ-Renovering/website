package com.banditdev.website.repository;

import com.banditdev.website.model.ArchivedRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ArchivedRequestRepository extends JpaRepository<ArchivedRequest, Long> {

    // ID som andet kriterie, så rækkefølgen er stabil, når to svar har samme tidspunkt
    List<ArchivedRequest> findAllByOrderByDateTimeRepliedDescRequestIdDesc();

    List<ArchivedRequest> findByDateTimeReceivedGreaterThanEqual(LocalDateTime since);

    List<ArchivedRequest> findByDateTimeRepliedGreaterThanEqual(LocalDateTime since);
}
