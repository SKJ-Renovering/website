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

    // Indbakken: alle forespørgsler der ikke er besvaret endnu, nyeste først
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

    // Gemmer den indloggede medarbejder som den, der har læst forespørgslen.
    // Id kommer fra login-sessionen, så man ikke kan sende en anden medarbejders id med.
    @PatchMapping("/requests/{id}/read")
    public ResponseEntity<Void> markRequestAsRead(@PathVariable Long id,
                                                  @AuthenticationPrincipal EmployeeUserDetails employee) {
        requestService.setReadStatus(id, true, employee.getEmployeeId());
        return ResponseEntity.noContent().build();
    }

    // Fjerner også hvem der sidst læste den
    @PatchMapping("/requests/{id}/unread")
    public ResponseEntity<Void> markRequestAsUnread(@PathVariable Long id) {
        requestService.setReadStatus(id, false, null);
        return ResponseEntity.noContent().build();
    }

    // Gemmer den interne note. Kaldes automatisk fra note-feltet, mens medarbejderen skriver.
    // En tom note sletter den. 400 hvis den er for lang.
    @PatchMapping("/requests/{id}/note")
    public ResponseEntity<Void> updateNote(@PathVariable Long id, @RequestBody NoteDTO dto) {
        requestService.updateNote(id, dto);
        return ResponseEntity.noContent().build();
    }

    // Mailen som kunden vil få den, til "Forhåndsvis" i dashboardet. Sender og gemmer intet.
    @PostMapping("/requests/{id}/reply/preview")
    public ResponseEntity<ReplyPreviewDTO> previewReply(@PathVariable Long id, @RequestBody ReplyDTO dto) {
        return ResponseEntity.ok(requestService.previewReply(id, dto));
    }

    // Sender svaret til kunden og flytter forespørgslen til arkivet.
    // Den indloggede medarbejder gemmes som "Besvaret af". Id kommer fra login-sessionen,
    // så man ikke kan sende en anden medarbejders id med.
    // 502 hvis mailen ikke kunne sendes (så er intet arkiveret).
    @PostMapping("/requests/{id}/reply")
    public ResponseEntity<Void> replyToRequest(@PathVariable Long id, @RequestBody ReplyDTO dto,
                                               @AuthenticationPrincipal EmployeeUserDetails employee) {
        requestService.replyToRequest(id, dto, employee.getEmployeeId());
        return ResponseEntity.noContent().build();
    }

    // Hele arkivet, nyeste svar først
    @GetMapping("/archived-requests")
    public ResponseEntity<List<ArchivedRequestDTO>> getArchivedRequests() {
        return ResponseEntity.ok(archivedRequestService.getArchivedRequests());
    }

    // Gemmer den interne note på en arkiveret forespørgsel. Resten af arkivet kan kun læses.
    @PatchMapping("/archived-requests/{id}/note")
    public ResponseEntity<Void> updateArchivedNote(@PathVariable Long id, @RequestBody NoteDTO dto) {
        archivedRequestService.updateNote(id, dto);
        return ResponseEntity.noContent().build();
    }
}
