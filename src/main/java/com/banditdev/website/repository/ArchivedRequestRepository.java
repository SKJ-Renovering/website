package com.banditdev.website.repository;

import com.banditdev.website.model.ArchivedRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ArchivedRequestRepository extends JpaRepository<ArchivedRequest, Long> {

    // Nyeste svar først. ID som andet kriterie, så rækkefølgen er stabil ved samme svartidspunkt.
    List<ArchivedRequest> findAllByOrderByDateTimeRepliedDescRequestIdDesc();

    // Til oversigten: modtaget / besvaret fra og med since
    List<ArchivedRequest> findByDateTimeReceivedGreaterThanEqual(LocalDateTime since);

    List<ArchivedRequest> findByDateTimeRepliedGreaterThanEqual(LocalDateTime since);
}
