package com.banditdev.website.controller;

import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.DTO.ArchivedRequestDTO;
import com.banditdev.website.config.EmployeeUserDetails;
import com.banditdev.website.model.Request;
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
    public ResponseEntity<List<Request>> getRequestsByIsRepliedFalseOrderByDateTimeReceivedDesc() {
        return ResponseEntity.ok(requestService.getRequestsByIsRepliedFalseOrderByDateTimeReceivedDesc());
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

    // Hele arkivet, nyeste svar først
    @GetMapping("/archived-requests")
    public ResponseEntity<List<ArchivedRequestDTO>> getArchivedRequests() {
        return ResponseEntity.ok(archivedRequestService.getArchivedRequests());
    }
}
