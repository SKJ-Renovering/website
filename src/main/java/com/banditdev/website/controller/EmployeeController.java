package com.banditdev.website.controller;

import com.banditdev.website.model.Request;
import com.banditdev.website.service.RequestService;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;

import java.util.List;

@Controller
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

        @PatchMapping("/requests/{id}/read")
        public ResponseEntity<Void> markRequestAsRead (@PathVariable Long id){
            return readStatusResponse(requestService.setReadStatus(id, true));
        }

    @PatchMapping("/requests/{id}/unread")
    public ResponseEntity<Void> markRequestAsUnread(@PathVariable Long id) {
        return readStatusResponse(requestService.setReadStatus(id, false));
    }

    private ResponseEntity<Void> readStatusResponse(boolean found) {
        if (found) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }
}
