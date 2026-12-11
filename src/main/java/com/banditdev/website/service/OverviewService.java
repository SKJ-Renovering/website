package com.banditdev.website.service;

import com.banditdev.website.DTO.OverviewDTO;
import com.banditdev.website.DTO.OverviewDayDTO;
import com.banditdev.website.DTO.OverviewRequestDTO;
import com.banditdev.website.model.ArchivedRequest;
import com.banditdev.website.model.Employee;
import com.banditdev.website.model.Request;
import com.banditdev.website.repository.ArchivedRequestRepository;
import com.banditdev.website.repository.EmployeeRepository;
import com.banditdev.website.repository.RequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.banditdev.website.exception.InvalidPeriodException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class OverviewService {

    public static final Set<Integer> ALLOWED_DAYS = Set.of(7, 14, 31);

    static final int LIST_LIMIT = 4;

    private final RequestRepository requestRepository;
    private final ArchivedRequestRepository archivedRequestRepository;
    private final EmployeeRepository employeeRepository;

    public OverviewService(RequestRepository requestRepository,
                           ArchivedRequestRepository archivedRequestRepository,
                           EmployeeRepository employeeRepository) {
        this.requestRepository = requestRepository;
        this.archivedRequestRepository = archivedRequestRepository;
        this.employeeRepository = employeeRepository;
    }

    @Transactional(readOnly = true)
    public OverviewDTO getOverview(int days) {
        return getOverview(days, LocalDateTime.now());
    }

    // "now" kan gives med, så testene ikke afhænger af uret
    @Transactional(readOnly = true)
    public OverviewDTO getOverview(int days, LocalDateTime now) {
        if (!ALLOWED_DAYS.contains(days)) {
            throw new InvalidPeriodException(days);
        }

        LocalDate today = now.toLocalDate();
        LocalDate firstDay = today.minusDays(days - 1);
        LocalDateTime since = firstDay.atStartOfDay();

        // Besvarede forespørgsler ligger i archived_requests, så modtagne skal tælles fra begge tabeller
        List<LocalDateTime> receivedTimes = new ArrayList<>();
        requestRepository.findByDateTimeReceivedGreaterThanEqual(since)
                .forEach(r -> receivedTimes.add(r.getDateTimeReceived()));
        archivedRequestRepository.findByDateTimeReceivedGreaterThanEqual(since)
                .forEach(a -> receivedTimes.add(a.getDateTimeReceived()));

        List<ArchivedRequest> replied = archivedRequestRepository.findByDateTimeRepliedGreaterThanEqual(since);

        Map<LocalDate, Long> receivedPerDay = countPerDay(receivedTimes);
        Map<LocalDate, Long> repliedPerDay = countPerDay(replied.stream().map(ArchivedRequest::getDateTimeReplied).toList());

        // Én post pr. dag, også for dage uden forespørgsler, så diagrammet ikke springer dage over
        List<OverviewDayDTO> perDay = new ArrayList<>();
        for (LocalDate day = firstDay; !day.isAfter(today); day = day.plusDays(1)) {
            perDay.add(new OverviewDayDTO(day,
                    receivedPerDay.getOrDefault(day, 0L),
                    repliedPerDay.getOrDefault(day, 0L)));
        }

        List<Request> unread = requestRepository.findByIsReadFalseOrderByDateTimeReceivedAsc();
        List<Request> read = requestRepository.findByIsReadTrueOrderByDateTimeReceivedAsc();

        return new OverviewDTO(
                days,
                receivedTimes.size(),
                replied.size(),
                averageReplyMinutes(replied),
                perDay,
                unread.stream().limit(LIST_LIMIT).map(r -> OverviewRequestDTO.from(r, null)).toList(),
                unread.size(),
                withReaderNames(read.stream().limit(LIST_LIMIT).toList()),
                read.size(),
                requestRepository.count(),
                requestRepository.countByIsReadFalse()
        );
    }

    private static Map<LocalDate, Long> countPerDay(List<LocalDateTime> times) {
        return times.stream()
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(LocalDateTime::toLocalDate, Collectors.counting()));
    }

    // Rækker uden modtaget-tidspunkt springes over. Returnerer null, hvis der ikke er nogen.
    private static Long averageReplyMinutes(List<ArchivedRequest> replied) {
        List<Long> minutes = replied.stream()
                .filter(a -> a.getDateTimeReceived() != null && a.getDateTimeReplied() != null)
                .map(a -> Duration.between(a.getDateTimeReceived(), a.getDateTimeReplied()).toMinutes())
                .toList();
        if (minutes.isEmpty()) {
            return null;
        }
        return Math.round(minutes.stream().mapToLong(Long::longValue).average().orElse(0));
    }

    // Henter alle navne i ét databasekald i stedet for ét pr. forespørgsel
    private List<OverviewRequestDTO> withReaderNames(List<Request> requests) {
        Set<Long> employeeIds = requests.stream()
                .map(Request::getLastReadByEmployeeId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, String> namesById = employeeRepository.findAllById(employeeIds).stream()
                .collect(Collectors.toMap(Employee::getEmployeeId,
                        e -> e.getEmployeeFirstName() + " " + e.getEmployeeLastName()));

        return requests.stream()
                .map(r -> OverviewRequestDTO.from(r, namesById.get(r.getLastReadByEmployeeId())))
                .toList();
    }
}
