package com.banditdev.website.controller;

import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.model.Request;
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

    public EmployeeController(RequestService requestService) {
        this.requestService = requestService;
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

    @PatchMapping("/requests/{id}/read")
    public ResponseEntity<Void> markRequestAsRead(@PathVariable Long id) {
        requestService.setReadStatus(id, true);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/requests/{id}/unread")
    public ResponseEntity<Void> markRequestAsUnread(@PathVariable Long id) {
        requestService.setReadStatus(id, false);
        return ResponseEntity.noContent().build();
    }
}
