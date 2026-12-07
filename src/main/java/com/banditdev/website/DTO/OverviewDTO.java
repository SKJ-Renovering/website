package com.banditdev.website.DTO;

import java.util.List;

// Alt hvad medarbejdernes oversigtsside (views/overview.js) skal bruge, i ét svar.
//
// Statistikken gælder hele firmaet for de sidste "days" dage (i dag medregnet):
//   received / replied     - forespørgsler modtaget / besvaret i perioden
//   averageReplyMinutes    - gns. tid fra modtaget til besvaret for dem der blev besvaret i perioden (null hvis ingen)
//   perDay                 - én post pr. dag, ældste først
//
// Listerne er de ældste forespørgsler der har ventet for længe (højst LIST_LIMIT af hver):
//   unread                 - ulæste og modtaget for mere end 48 timer siden
//   read                   - læste, men ikke besvaret, og modtaget for mere end 72 timer siden
//   unreadCount/readCount  - hvor mange der er i alt, også dem der ikke kom med i listen
//
//   waitingCount           - alle forespørgsler der ikke er besvaret endnu
//   unreadTotal            - alle ulæste (til tallet på Indbakke i skinnen)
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
