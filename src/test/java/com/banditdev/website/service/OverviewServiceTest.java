package com.banditdev.website.service;

import com.banditdev.website.DTO.OverviewDTO;
import com.banditdev.website.model.ArchivedRequest;
import com.banditdev.website.model.Employee;
import com.banditdev.website.model.Request;
import com.banditdev.website.repository.ArchivedRequestRepository;
import com.banditdev.website.repository.EmployeeRepository;
import com.banditdev.website.repository.RequestRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

// Unit-tests, repositories er mocket
@ExtendWith(MockitoExtension.class)
class OverviewServiceTest {

    private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 4, 12, 0);

    @Mock
    private RequestRepository requestRepository;

    @Mock
    private ArchivedRequestRepository archivedRequestRepository;

    @Mock
    private EmployeeRepository employeeRepository;

    @InjectMocks
    private OverviewService overviewService;

    private Request request(String firstName, LocalDateTime received) {
        Request r = new Request("Body", firstName, "Hansen", firstName.toLowerCase() + "@mail.dk", "12345678");
        r.setDateTimeReceived(received);
        return r;
    }

    private ArchivedRequest archived(LocalDateTime received, LocalDateTime replied) {
        return new ArchivedRequest(1L, replied, received, null, "a@mail.dk", "Hansen", "Anna", "Body", 99L, null);
    }

    @Test
    void getOverview_rejectsOtherPeriods() {
        assertThrows(ResponseStatusException.class, () -> overviewService.getOverview(10, NOW));
    }

    @Test
    void getOverview_countsBothTablesAndSplitsPerDay() {
        LocalDate today = NOW.toLocalDate();
        LocalDateTime since = today.minusDays(6).atStartOfDay();

        // 2 aktive modtaget i dag, 1 arkiveret modtaget for 2 dage siden og besvaret i går efter 24 timer
        when(requestRepository.findByDateTimeReceivedGreaterThanEqual(since)).thenReturn(List.of(
                request("Anna", NOW.minusHours(1)), request("Bo", NOW.minusHours(2))));
        ArchivedRequest a = archived(NOW.minusDays(2), NOW.minusDays(1));
        when(archivedRequestRepository.findByDateTimeReceivedGreaterThanEqual(since)).thenReturn(List.of(a));
        when(archivedRequestRepository.findByDateTimeRepliedGreaterThanEqual(since)).thenReturn(List.of(a));

        OverviewDTO overview = overviewService.getOverview(7, NOW);

        assertThat(overview.received()).isEqualTo(3);
        assertThat(overview.replied()).isEqualTo(1);
        assertThat(overview.averageReplyMinutes()).isEqualTo(24 * 60L);
        assertThat(overview.perDay()).hasSize(7);
        assertThat(overview.perDay().get(0).date()).isEqualTo(today.minusDays(6));
        assertThat(overview.perDay().get(6).received()).isEqualTo(2);  // i dag
        assertThat(overview.perDay().get(5).replied()).isEqualTo(1);   // i går
        assertThat(overview.perDay().get(4).received()).isEqualTo(1);  // for 2 dage siden
    }

    @Test
    void getOverview_noRepliesGivesNullAverage() {
        OverviewDTO overview = overviewService.getOverview(14, NOW);

        assertThat(overview.averageReplyMinutes()).isNull();
        assertThat(overview.perDay()).hasSize(14);
    }

    @Test
    void getOverview_usesCutoffsAndLimitsListsToFour() {
        List<Request> unread = List.of(
                request("A", NOW.minusDays(6)), request("B", NOW.minusDays(5)), request("C", NOW.minusDays(4)),
                request("D", NOW.minusDays(3)), request("E", NOW.minusDays(3)), request("F", NOW.minusDays(2).minusHours(1)));
        when(requestRepository.findByIsRepliedFalseAndIsReadFalseAndDateTimeReceivedBeforeOrderByDateTimeReceivedAsc(NOW.minusHours(48)))
                .thenReturn(unread);

        Request read = request("G", NOW.minusDays(4));
        read.setIsRead(true);
        read.setLastReadByEmployeeId(2L);
        when(requestRepository.findByIsRepliedFalseAndIsReadTrueAndDateTimeReceivedBeforeOrderByDateTimeReceivedAsc(NOW.minusHours(72)))
                .thenReturn(List.of(read));

        Employee employee = mock(Employee.class);
        when(employee.getEmployeeId()).thenReturn(2L);
        when(employee.getEmployeeFirstName()).thenReturn("Alexander");
        when(employee.getEmployeeLastName()).thenReturn("Jensen");
        when(employeeRepository.findAllById(any())).thenReturn(List.of(employee));

        when(requestRepository.countByIsRepliedFalse()).thenReturn(9L);
        when(requestRepository.countByIsRepliedFalseAndIsReadFalse()).thenReturn(7L);

        OverviewDTO overview = overviewService.getOverview(7, NOW);

        assertThat(overview.unread()).hasSize(4);
        assertThat(overview.unread().get(0).customerFirstName()).isEqualTo("A");
        assertThat(overview.unreadCount()).isEqualTo(6);
        assertThat(overview.read()).hasSize(1);
        assertThat(overview.read().get(0).readByEmployeeName()).isEqualTo("Alexander Jensen");
        assertThat(overview.readCount()).isEqualTo(1);
        assertThat(overview.waitingCount()).isEqualTo(9);
        assertThat(overview.unreadTotal()).isEqualTo(7);
    }
}
