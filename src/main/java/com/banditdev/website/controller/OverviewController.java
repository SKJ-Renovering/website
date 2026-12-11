package com.banditdev.website.controller;

import com.banditdev.website.DTO.OverviewDTO;
import com.banditdev.website.service.OverviewService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/employee/overview")
public class OverviewController {

    private final OverviewService overviewService;

    public OverviewController(OverviewService overviewService) {
        this.overviewService = overviewService;
    }

    // Kun 7, 14 og 31 dage er tilladt. Andre værdier giver 400.
    @GetMapping
    public ResponseEntity<OverviewDTO> getOverview(@RequestParam(defaultValue = "7") int days) {
        return ResponseEntity.ok(overviewService.getOverview(days));
    }
}
