package com.banditdev.website.controller;

import com.banditdev.website.DTO.ArchivedRequestDTO;
import com.banditdev.website.model.Request;
import com.banditdev.website.service.ArchivedRequestService;
import com.banditdev.website.service.RequestService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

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

    // TODO: employeeId skal komme fra den indloggede medarbejder, når Spring Security er med.
    // Indtil da kan den sendes med som ?employeeId=, og uden den gemmes null.
    @PatchMapping("/requests/{id}/read")
    public ResponseEntity<Void> markRequestAsRead(@PathVariable Long id,
                                                  @RequestParam(required = false) Long employeeId) {
        requestService.setReadStatus(id, true, employeeId);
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
