package com.banditdev.website.DTO;

import java.time.LocalDate;

// Én dag i oversigtens diagram: hvor mange forespørgsler kom ind, og hvor mange blev besvaret
public record OverviewDayDTO(LocalDate date, long received, long replied) {
}
