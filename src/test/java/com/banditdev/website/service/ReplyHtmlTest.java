package com.banditdev.website.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// Rensningen af HTML fra tekst-editoren i "Skriv svar". Det er den, der gør det sikkert at sende HTML'en til kunder.
class ReplyHtmlTest {

    @Test
    void clean_keepsNormalFormatting() {
        String html = "<div>Hej <b>Anna</b>, <i>tak</i> og <u>velkommen</u></div>"
                + "<ul><li>Et</li></ul><ol><li>To</li></ol><div><br></div>";

        String clean = ReplyHtml.clean(html);

        assertThat(clean).contains("<b>Anna</b>", "<i>tak</i>", "<u>velkommen</u>",
                "<ul><li>Et</li></ul>", "<ol><li>To</li></ol>", "<br>");
    }

    @Test
    void clean_removesScriptsStylesAndEventHandlers() {
        String html = "<div onclick=\"steal()\" style=\"color:red\">Hej</div>"
                + "<script>alert(1)</script><img src=x onerror=alert(1)><iframe src=\"https://evil.example\"></iframe>";

        String clean = ReplyHtml.clean(html);

        assertThat(clean).contains("Hej")
                .doesNotContain("script", "onclick", "style", "img", "onerror", "iframe", "alert");
    }

    @Test
    void clean_keepsSafeLinksAndRemovesJavascriptLinks() {
        String clean = ReplyHtml.clean(
                "<a href=\"https://skj.dk\">Hjemmeside</a> <a href=\"javascript:alert(1)\">Klik</a>");

        assertThat(clean).contains("href=\"https://skj.dk\"", "rel=\"noopener noreferrer\"", "color:#2F7D5B", "Klik")
                .doesNotContain("javascript");
    }

    @Test
    void clean_null_returnsEmpty() {
        assertThat(ReplyHtml.clean(null)).isEmpty();
    }

    @Test
    void visibleText_emptyLinesOnly_isEmpty() {
        assertThat(ReplyHtml.visibleText("<div><br></div><div>  </div>")).isEmpty();
        assertThat(ReplyHtml.visibleText("<div>Hej <b>Anna</b></div>")).isEqualTo("Hej Anna");
    }

    @Test
    void toPlainText_keepsLinesListsAndLinkAddresses() {
        String text = ReplyHtml.toPlainText("<div>Hej Anna,</div><div><br></div><div>Vi tilbyder:</div>"
                + "<ul><li>Nye vinduer</li><li>Montering</li></ul>"
                + "<div>Se <a href=\"https://skj.dk\">vores projekter</a></div>");

        assertThat(text).startsWith("Hej Anna,\n")
                .contains("Vi tilbyder:", "- Nye vinduer\n- Montering", "vores projekter (https://skj.dk)")
                .doesNotContain("<", ">");
    }
}
