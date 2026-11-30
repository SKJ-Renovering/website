package com.banditdev.website.controller;

import com.banditdev.website.DTO.CreateRequestDTO;
import com.banditdev.website.DTO.RequestResponseDTO;
import com.banditdev.website.service.RequestService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/requests")
public class CustomerController {
    private final RequestService requestService;

    public CustomerController(RequestService requestService) {
        this.requestService = requestService;
    }

    @PostMapping
    public ResponseEntity<RequestResponseDTO> createRequest(@RequestBody CreateRequestDTO dto) {
        RequestResponseDTO response = requestService.createRequest(dto);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
