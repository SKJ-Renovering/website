package com.banditdev.website.service;

import com.banditdev.website.DTO.InboxRequestDTO;
import com.banditdev.website.DTO.NoteDTO;
import com.banditdev.website.DTO.ReplyDTO;
import com.banditdev.website.DTO.ReplyPreviewDTO;
import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.exception.MailDeliveryException;
import com.banditdev.website.DTO.RequestResponseDTO;
import com.banditdev.website.exception.EmployeeNotFoundException;
import com.banditdev.website.exception.InvalidRequestException;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.model.ArchivedRequest;
import com.banditdev.website.model.Request;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.repository.ArchivedRequestRepository;
import com.banditdev.website.repository.EmployeeRepository;
import com.banditdev.website.repository.RequestRepository;
import com.banditdev.website.exception.EmployeeNotFoundException;
import com.banditdev.website.exception.InvalidRequestException;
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

    @Mock
    private EmployeeRepository employeeRepository;

    @Mock
    private MailService mailService;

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
    void getInboxRequests_mapsEntitiesToDtosInRepositoryOrder() {
        Request anna = request("Anna");
        anna.setIsRead(true);
        anna.setNote("Ring først");
        Request bo = request("Bo");
        when(requestRepository.findAllByOrderByDateTimeReceivedDesc()).thenReturn(List.of(anna, bo));

        List<InboxRequestDTO> result = requestService.getInboxRequests();

        assertThat(result).extracting(InboxRequestDTO::customerFirstName).containsExactly("Anna", "Bo");
        assertThat(result.get(0).isRead()).isTrue();
        assertThat(result.get(0).note()).isEqualTo("Ring først");
        assertThat(result.get(1).isRead()).isFalse();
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
        verify(mailService).sendRequestConfirmation(saved); // bekræftelsesmail sendes for den gemte henvendelse
    }

    @Test
    void createRequest_invalidDto_throwsAndDoesNotSave() {
        doThrow(new InvalidRequestException(Map.of("customerEmail", "Please enter a valid email address")))
                .when(requestValidator).validate(any());

        assertThrows(InvalidRequestException.class, () -> requestService.createRequest(validDto()));
        verify(requestRepository, never()).save(any());
        verify(mailService, never()).sendRequestConfirmation(any());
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
        LocalDateTime firstRead = LocalDateTime.of(2026, 11, 20, 9, 30);
        when(r.getDateTimeFirstRead()).thenReturn(firstRead);
        when(r.getNote()).thenReturn("Ring før kl. 16");

        requestService.archiveRequest(r, 3L);

        ArgumentCaptor<ArchivedRequest> captor = ArgumentCaptor.forClass(ArchivedRequest.class);
        verify(archivedRequestRepository).save(captor.capture());
        assertThat(captor.getValue().getNote()).isEqualTo("Ring før kl. 16");
        assertThat(captor.getValue().getOldRequestId()).isEqualTo(7L);
        assertThat(captor.getValue().getEmployeeId()).isEqualTo(3L);
        assertThat(captor.getValue().getCustomerEmail()).isEqualTo("anna@mail.dk");
        assertThat(captor.getValue().getDateTimeFirstRead()).isEqualTo(firstRead);
    }

    @Test
    void setReadStatus_read_savesEmployee() {
        Request r = request("Anna");
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));
        when(employeeRepository.existsById(3L)).thenReturn(true);

        requestService.setReadStatus(1L, true, 3L);

        assertThat(r.getIsRead()).isTrue();
        assertThat(r.getLastReadByEmployeeId()).isEqualTo(3L);
    }



    @Test
    void setReadStatus_unread_clearsEmployee() {
        Request r = request("Anna");
        r.setIsRead(true);
        r.setLastReadByEmployeeId(3L);
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));

        requestService.setReadStatus(1L, false, null);

        assertThat(r.getIsRead()).isFalse();
        assertThat(r.getLastReadByEmployeeId()).isNull();
    }

    @Test
    void setReadStatus_unknownEmployee_throwsAndChangesNothing() {
        Request r = request("Anna");
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));
        when(employeeRepository.existsById(99L)).thenReturn(false);

        assertThrows(EmployeeNotFoundException.class, () -> requestService.setReadStatus(1L, true, 99L));
        assertThat(r.getIsRead()).isFalse();
        assertThat(r.getLastReadByEmployeeId()).isNull();
    }

    @Test
    void setReadStatus_firstRead_setsDateTimeFirstRead() {
        Request r = request("Anna");
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));
        LocalDateTime before = LocalDateTime.now();

        requestService.setReadStatus(1L, true, null);

        assertThat(r.getDateTimeFirstRead()).isBetween(before, LocalDateTime.now());
    }

    @Test
    void setReadStatus_readAgain_keepsFirstReadTime() {
        Request r = request("Anna");
        LocalDateTime firstRead = LocalDateTime.of(2026, 11, 20, 9, 0);
        r.markFirstReadIfUnset(firstRead);
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));

        requestService.setReadStatus(1L, true, null);

        assertThat(r.getDateTimeFirstRead()).isEqualTo(firstRead);
    }

    @Test
    void setReadStatus_unread_clearsFirstReadTime() {
        Request r = request("Anna");
        r.markFirstReadIfUnset(LocalDateTime.of(2026, 11, 20, 9, 0));
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));

        requestService.setReadStatus(1L, false, null);

        assertThat(r.getDateTimeFirstRead()).isNull();
    }

    @Test
    void setReadStatus_unreadThenRead_setsNewFirstReadTime() {
        Request r = request("Anna");
        r.markFirstReadIfUnset(LocalDateTime.of(2026, 11, 20, 9, 0));
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));
        LocalDateTime before = LocalDateTime.now();

        requestService.setReadStatus(1L, false, null);
        requestService.setReadStatus(1L, true, null);

        assertThat(r.getDateTimeFirstRead()).isBetween(before, LocalDateTime.now());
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

    // ---- Svar til kunden ----

    @Test
    void replyToRequest_archivesWithReplyAndSendsMail() {
        Request r = request("Anna");
        when(requestRepository.findById(5L)).thenReturn(Optional.of(r));

        requestService.replyToRequest(5L, new ReplyDTO("  Vedr. terrasse  ",
                "<div>Hej Anna,</div><div><b>Tak</b> for din henvendelse.</div><script>alert(1)</script>"), null);

        // Det rensede svar er det, der både gemmes og sendes
        ArgumentCaptor<ArchivedRequest> captor = ArgumentCaptor.forClass(ArchivedRequest.class);
        verify(archivedRequestRepository).save(captor.capture());
        String savedBody = captor.getValue().getReplyBody();
        assertThat(captor.getValue().getReplySubject()).isEqualTo("Vedr. terrasse");
        assertThat(savedBody).contains("Hej Anna,", "<b>Tak</b>").doesNotContain("script", "alert");
        verify(mailService).sendReply(r, "Vedr. terrasse", savedBody);
    }

    @Test
    void replyToRequest_onlyEmptyLines_throwsRequired() {
        when(requestRepository.findById(5L)).thenReturn(Optional.of(request("Anna")));

        InvalidRequestException e = assertThrows(InvalidRequestException.class,
                () -> requestService.replyToRequest(5L, new ReplyDTO("Emne", "<div><br></div><script>x</script>"), null));

        assertThat(e.getErrors()).containsKey("body");
        verifyNoInteractions(mailService);
    }

    @Test
    void replyToRequest_mailFails_exceptionPropagatesSoTransactionRollsBack() {
        Request r = request("Anna");
        when(requestRepository.findById(5L)).thenReturn(Optional.of(r));
        doThrow(new MailDeliveryException("nede", null)).when(mailService).sendReply(any(), any(), any());

        assertThrows(MailDeliveryException.class,
                () -> requestService.replyToRequest(5L, new ReplyDTO("Emne", "Tekst"), null));
    }

    @Test
    void replyToRequest_blankSubjectAndBody_throwsAndSendsNothing() {
        when(requestRepository.findById(5L)).thenReturn(Optional.of(request("Anna")));

        InvalidRequestException e = assertThrows(InvalidRequestException.class,
                () -> requestService.replyToRequest(5L, new ReplyDTO(" ", "\n"), null));

        assertThat(e.getErrors()).containsKeys("subject", "body");
        verifyNoInteractions(mailService, archivedRequestRepository);
    }

    @Test
    void replyToRequest_unknownId_throwsNotFound() {
        when(requestRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RequestNotFoundException.class,
                () -> requestService.replyToRequest(99L, new ReplyDTO("Emne", "Tekst"), null));
        verifyNoInteractions(mailService);
    }

    @Test
    void previewReply_rendersWithPreviewLogoAndSavesNothing() {
        Request r = request("Anna");
        when(requestRepository.findById(5L)).thenReturn(Optional.of(r));
        when(mailService.fromLabel()).thenReturn("SKJ Renovering <noreply@example.com>");
        when(mailService.renderReply(r, "Emne", "<div><b>Tekst</b></div>", MailService.LOGO_PREVIEW_URL))
                .thenReturn("<html>mail</html>");

        ReplyPreviewDTO preview = requestService.previewReply(5L,
                new ReplyDTO("Emne", "<div onclick=\"x()\"><b>Tekst</b></div>"));

        assertThat(preview.html()).isEqualTo("<html>mail</html>");
        assertThat(preview.to()).isEqualTo("anna@mail.dk");
        verify(mailService, never()).sendReply(any(), any(), any());
        verifyNoInteractions(archivedRequestRepository);
    }

    // ---- Intern note ----

    @Test
    void updateNote_savesNoteAsTyped() {
        Request r = request("Anna");
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));

        requestService.updateNote(1L, new NoteDTO("  Ring før kl. 16\nHar hund  "));

        assertThat(r.getNote()).isEqualTo("  Ring før kl. 16\nHar hund  ");
    }

    @Test
    void updateNote_blank_removesNote() {
        Request r = request("Anna");
        r.setNote("Gammel note");
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));

        requestService.updateNote(1L, new NoteDTO(" \n "));

        assertThat(r.getNote()).isNull();
    }

    @Test
    void updateNote_tooLong_throwsAndKeepsOldNote() {
        Request r = request("Anna");
        r.setNote("Gammel note");
        when(requestRepository.findById(1L)).thenReturn(Optional.of(r));
        String tooLong = "x".repeat(RequestService.MAX_NOTE_LENGTH + 1);

        assertThrows(InvalidRequestException.class, () -> requestService.updateNote(1L, new NoteDTO(tooLong)));
        assertThat(r.getNote()).isEqualTo("Gammel note");
    }

    @Test
    void updateNote_unknownId_throwsNotFound() {
        when(requestRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RequestNotFoundException.class, () -> requestService.updateNote(99L, new NoteDTO("x")));
    }
}
