package com.banditdev.website.service;

import com.banditdev.website.DTO.NoteDTO;
import com.banditdev.website.exception.InvalidRequestException;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.model.ArchivedRequest;
import com.banditdev.website.repository.ArchivedRequestRepository;
import com.banditdev.website.repository.EmployeeRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

// Unit-tests af noten i arkivet. Repositories er mocket.
@ExtendWith(MockitoExtension.class)
class ArchivedRequestServiceTest {

    @Mock
    private ArchivedRequestRepository archivedRequestRepository;

    @Mock
    private EmployeeRepository employeeRepository;

    @InjectMocks
    private ArchivedRequestService archivedRequestService;

    @Test
    void updateNote_savesNote() {
        ArchivedRequest archived = new ArchivedRequest();
        when(archivedRequestRepository.findById(5L)).thenReturn(Optional.of(archived));

        archivedRequestService.updateNote(5L, new NoteDTO("Kunden har betalt"));

        assertThat(archived.getNote()).isEqualTo("Kunden har betalt");
    }

    @Test
    void updateNote_blank_removesNote() {
        ArchivedRequest archived = new ArchivedRequest();
        archived.setNote("Gammel note");
        when(archivedRequestRepository.findById(5L)).thenReturn(Optional.of(archived));

        archivedRequestService.updateNote(5L, new NoteDTO("   "));

        assertThat(archived.getNote()).isNull();
    }

    @Test
    void updateNote_tooLong_throwsAndKeepsOldNote() {
        ArchivedRequest archived = new ArchivedRequest();
        archived.setNote("Gammel note");
        String tooLong = "x".repeat(RequestService.MAX_NOTE_LENGTH + 1);

        assertThrows(InvalidRequestException.class,
                () -> archivedRequestService.updateNote(5L, new NoteDTO(tooLong)));
        assertThat(archived.getNote()).isEqualTo("Gammel note");
    }

    @Test
    void updateNote_unknownId_throwsNotFound() {
        when(archivedRequestRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RequestNotFoundException.class,
                () -> archivedRequestService.updateNote(99L, new NoteDTO("x")));
    }
}
