package com.banditdev.website.controller;

import com.banditdev.website.DTO.InboxRequestDTO;
import com.banditdev.website.DTO.NoteDTO;
import com.banditdev.website.DTO.ReplyDTO;
import com.banditdev.website.DTO.ReplyPreviewDTO;
import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.DTO.ArchivedRequestDTO;
import com.banditdev.website.config.EmployeeUserDetails;
import com.banditdev.website.service.ArchivedRequestService;
import com.banditdev.website.service.RequestService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employee")
public class EmployeeController {

    private final RequestService requestService;
    private final ArchivedRequestService archivedRequestService;

    public EmployeeController(RequestService requestService, ArchivedRequestService archivedRequestService) {
        this.requestService = requestService;
        this.archivedRequestService = archivedRequestService;
    }

    @GetMapping("/requests")
    public ResponseEntity<List<InboxRequestDTO>> getInboxRequests() {
        return ResponseEntity.ok(requestService.getInboxRequests());
    }

    @DeleteMapping("/requests/{id}")
    public ResponseEntity<Void> deleteRequest(@PathVariable Long id) {
        requestService.deleteRequestById(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/requests/{id}")
    public ResponseEntity<Void> updateRequest(@PathVariable Long id, @RequestBody RequestDTO dto) {
        requestService.updateRequest(id, dto);
        return ResponseEntity.noContent().build();
    }

    // Medarbejderens id tages fra login-sessionen, så klienten ikke kan angive en anden medarbejder
    @PatchMapping("/requests/{id}/read")
    public ResponseEntity<Void> markRequestAsRead(@PathVariable Long id,
                                                  @AuthenticationPrincipal EmployeeUserDetails employee) {
        requestService.setReadStatus(id, true, employee.getEmployeeId());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/requests/{id}/unread")
    public ResponseEntity<Void> markRequestAsUnread(@PathVariable Long id) {
        requestService.setReadStatus(id, false, null);
        return ResponseEntity.noContent().build();
    }

    // Kaldes løbende fra note-feltet, mens der skrives. En tom note sletter noten.
    @PatchMapping("/requests/{id}/note")
    public ResponseEntity<Void> updateNote(@PathVariable Long id, @RequestBody NoteDTO dto) {
        requestService.updateNote(id, dto);
        return ResponseEntity.noContent().build();
    }

    // Bygger mailen præcis som den sendes, men sender og gemmer intet
    @PostMapping("/requests/{id}/reply/preview")
    public ResponseEntity<ReplyPreviewDTO> previewReply(@PathVariable Long id, @RequestBody ReplyDTO dto) {
        return ResponseEntity.ok(requestService.previewReply(id, dto));
    }

    // Sender mailen og arkiverer forespørgslen. Kan mailen ikke sendes, svares 502, og intet arkiveres.
    @PostMapping("/requests/{id}/reply")
    public ResponseEntity<Void> replyToRequest(@PathVariable Long id, @RequestBody ReplyDTO dto,
                                               @AuthenticationPrincipal EmployeeUserDetails employee) {
        requestService.replyToRequest(id, dto, employee.getEmployeeId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/archived-requests")
    public ResponseEntity<List<ArchivedRequestDTO>> getArchivedRequests() {
        return ResponseEntity.ok(archivedRequestService.getArchivedRequests());
    }

    // Noten er det eneste, der kan ændres på en arkiveret forespørgsel
    @PatchMapping("/archived-requests/{id}/note")
    public ResponseEntity<Void> updateArchivedNote(@PathVariable Long id, @RequestBody NoteDTO dto) {
        archivedRequestService.updateNote(id, dto);
        return ResponseEntity.noContent().build();
    }
}
