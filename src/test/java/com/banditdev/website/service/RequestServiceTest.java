package com.banditdev.website.service;

import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.DTO.RequestResponseDTO;
import com.banditdev.website.exception.InvalidRequestException;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.model.ArchivedRequest;
import com.banditdev.website.model.Request;
import com.banditdev.website.repository.ArchivedRequestRepository;
import com.banditdev.website.repository.RequestRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

// Unit-tests, Repository and Validator has been mocked.
@ExtendWith(MockitoExtension.class)
class RequestServiceTest {

    @Mock
    private RequestRepository requestRepository;

    @Mock
    private RequestValidator requestValidator;

    @Mock
    private ArchivedRequestRepository archivedRequestRepository;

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
    private RequestDTO validDto() {
        return new RequestDTO("Anna",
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

    @Test
    void archiveRequest_savesArchivedCopy() {
        Request r = mock(Request.class);
        when(r.getRequestId()).thenReturn(7L);
        when(r.getCustomerEmail()).thenReturn("anna@mail.dk");

        requestService.archiveRequest(r, 3L);

        ArgumentCaptor<ArchivedRequest> captor = ArgumentCaptor.forClass(ArchivedRequest.class);
        verify(archivedRequestRepository).save(captor.capture());
        assertThat(captor.getValue().getOldRequestId()).isEqualTo(7L);
        assertThat(captor.getValue().getEmployeeId()).isEqualTo(3L);
        assertThat(captor.getValue().getCustomerEmail()).isEqualTo("anna@mail.dk");
    }

    @Test
    void archiveRequest_deletesOriginal() {
        Request r = mock(Request.class);
        when(r.getRequestId()).thenReturn(7L);

        requestService.archiveRequest(r, 3L);

        verify(requestRepository).deleteById(7L);
    }

    @Test
    void updateRequest_validDto_updatesTrimmedAndNormalizedFields() {
        Request existing = request("Old");

        LocalDateTime received = LocalDateTime.of(2026, 11, 1, 10, 0);
        existing.setIsRead(true);
        existing.setIsReplied(true);
        existing.setDateTimeReceived(received);

        when(requestRepository.findById(1L)).thenReturn(Optional.of(existing));
        RequestDTO dto = new RequestDTO(
                "  Anna ",
                " Jensen ",
                "  ANNA@Mail.DK ",
                "   ",
                " Ny beskrivelse ");

        requestService.updateRequest(1L, dto);

        assertThat(existing.getCustomerFirstName()).isEqualTo("Anna");
        assertThat(existing.getCustomerLastName()).isEqualTo("Jensen");
        assertThat(existing.getCustomerEmail()).isEqualTo("anna@mail.dk");
        assertThat(existing.getCustomerPhoneNumber()).isNull();
        assertThat(existing.getRequestBody()).isEqualTo("Ny beskrivelse");
        assertThat(existing.getIsRead()).isTrue();
        assertThat(existing.getIsReplied()).isTrue();
        assertThat(existing.getDateTimeReceived()).isEqualTo(received);
    }

    @Test
    void updateRequest_unknownId_throwsNotFound() {
        when(requestRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RequestNotFoundException.class, () -> requestService.updateRequest(99L, validDto()));
    }

    @Test
    void updateRequest_invalidDto_throwsAndDoesNotLookUp() {
        doThrow(new InvalidRequestException(Map.of("customerEmail", "Please enter a valid email address")))
                .when(requestValidator).validate(any());

        assertThrows(InvalidRequestException.class, () -> requestService.updateRequest(1L, validDto()));
        verify(requestRepository, never()).findById(any());
    }
}
