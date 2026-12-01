package com.banditdev.website.service;

import com.banditdev.website.DTO.CreateRequestDTO;
import com.banditdev.website.DTO.RequestResponseDTO;
import com.banditdev.website.exception.InvalidRequestException;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.model.Request;
import com.banditdev.website.repository.RequestRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

// Unit-tests, Repository and Validator has been mocked.
@ExtendWith(MockitoExtension.class)
class RequestServiceTest {

    @Mock
    private RequestRepository requestRepository;

    @Mock
    private RequestValidator requestValidator;

    @InjectMocks
    private RequestService requestService;

    private Request request(String firstName) {
        return new Request("Body", firstName, "Hansen", firstName.toLowerCase() + "@mail.dk", "12345678");
    }

    @Test
    void getAllRequests() {
        List<Request> requests = List.of(request("Anna"), request("Bo"));
        when(requestRepository.findAll()).thenReturn(requests);

        assertThat(requestService.getAllRequests()).isEqualTo(requests);
    }

    @Test
    void getRequestsByIsRepliedFalseOrderByDateTimeReceivedDesc() {
        List<Request> requests = List.of(request("Anna"));
        when(requestRepository.findByIsRepliedFalseOrderByDateTimeReceivedDesc()).thenReturn(requests);

        assertThat(requestService.getRequestsByIsRepliedFalseOrderByDateTimeReceivedDesc()).isEqualTo(requests);
    }

    @Test
    void getRequestById() {
        Request r = request("Anna");
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));

        assertThat(requestService.getRequestById(1L)).contains(r);
    }

    @Test
    void createRequest_validDto_returnsMappedResponse() {
        Request saved = mock(Request.class);
        LocalDateTime received = LocalDateTime.of(2026, 11, 30, 10, 0);
        when(saved.getRequestId()).thenReturn(1L);
        when(saved.getDateTimeReceived()).thenReturn(received);
        when(requestRepository.save(any(Request.class))).thenReturn(saved);

        RequestResponseDTO response = requestService.createRequest(validDto());

        assertThat(response.requestId()).isEqualTo(1L);
        assertThat(response.dateTimeReceived()).isEqualTo(received);
    }

    @Test
    void createRequest_invalidDto_throwsAndDoesNotSave() {
        doThrow(new InvalidRequestException(Map.of("customerEmail", "Please enter a valid email address")))
                .when(requestValidator).validate(any());

        assertThrows(InvalidRequestException.class, () -> requestService.createRequest(validDto()));
        verify(requestRepository, never()).save(any());
    }

    //Helper method
    private CreateRequestDTO validDto() {
        return new CreateRequestDTO("Anna",
                "Hansen",
                "anna@mail.dk",
                "12345678",
                "Jeg kunne godt tænke mig en ny terrasse");
    }

    @Test
    void deleteRequestById_existing_deletes() {
        when(requestRepository.existsById(1L)).thenReturn(true);

        requestService.deleteRequestById(1L);

        verify(requestRepository).deleteById(1L);
    }

    // --- isRead ---

    @Test
    void setReadStatus_false_marksRequestAsUnread() {
        Request r = request("Anna");
        r.setIsRead(true);
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));

        requestService.setReadStatus(1L, false);

        assertThat(r.getIsRead()).isFalse();
    }

    @Test
    void setReadStatus_unknownId_throwsNotFound() {
        when(requestRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RequestNotFoundException.class, () -> requestService.setReadStatus(99L, true));
    }
}
