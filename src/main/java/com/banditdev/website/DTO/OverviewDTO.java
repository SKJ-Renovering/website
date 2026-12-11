package com.banditdev.website.DTO;

import java.util.List;

// Statistikken gælder de sidste "days" dage, i dag medregnet. averageReplyMinutes er null, hvis intet er besvaret i perioden.
// unread og read indeholder højst OverviewService.LIST_LIMIT forespørgsler, ældste først.
// unreadCount og readCount er det samlede antal, også dem der ikke kom med i listerne.
public record OverviewDTO(
        int days,
        long received,
        long replied,
        Long averageReplyMinutes,
        List<OverviewDayDTO> perDay,
        List<OverviewRequestDTO> unread,
        long unreadCount,
        List<OverviewRequestDTO> read,
        long readCount,
        long waitingCount,
        long unreadTotal
) {
}
