package com.banditdev.website.DTO;

import java.time.LocalDate;

public record OverviewDayDTO(LocalDate date, long received, long replied) {
}
