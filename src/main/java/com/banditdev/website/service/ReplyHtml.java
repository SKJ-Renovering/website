package com.banditdev.website.service;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.safety.Safelist;

// Svaret fra tekst-editoren i "Skriv svar" er HTML. Det kommer fra browseren, så det renses her,
// før det vises i forhåndsvisningen, sendes til kunden eller gemmes i arkivet.
// Kun almindelig tekstformatering bliver tilbage: fed, kursiv, understreget, lister, links og linjeskift.
// Alt andet (scripts, styles, billeder, attributter som onclick) fjernes.
public final class ReplyHtml {

    private static final Safelist ALLOWED = new Safelist()
            .addTags("b", "strong", "i", "em", "u", "ul", "ol", "li", "p", "div", "br", "a")
            .addAttributes("a", "href")
            .addProtocols("a", "href", "http", "https", "mailto")
            .addEnforcedAttribute("a", "rel", "noopener noreferrer")
            // Links i skovgrøn som resten af siden (mailprogrammer ignorerer <style>, så det skal stå på linket)
            .addEnforcedAttribute("a", "style", "color:#2F7D5B;");

    // Ingen ekstra linjeskift og indrykning i output, så teksten ser ud præcis som i editoren
    private static final Document.OutputSettings OUTPUT = new Document.OutputSettings().prettyPrint(false);

    private ReplyHtml() {
    }

    // Returnerer HTML med kun de tilladte tags. null bliver til "".
    public static String clean(String html) {
        if (html == null) {
            return "";
        }
        return Jsoup.clean(html, "", ALLOWED, OUTPUT).strip();
    }

    // Kun den synlige tekst, uden tags. Bruges til at tjekke at svaret ikke er tomt, og til længdegrænsen.
    public static String visibleText(String html) {
        return Jsoup.parse(html == null ? "" : html).text().strip();
    }

    // Tekstudgaven af mailen (til mailprogrammer der ikke viser HTML).
    // Linjer, afsnit og listepunkter bliver til linjeskift, og links får adressen i parentes.
    public static String toPlainText(String html) {
        Document doc = Jsoup.parse(html == null ? "" : html);
        doc.outputSettings(OUTPUT);
        doc.select("a[href]").forEach(a -> {
            String href = a.attr("href");
            if (!href.isBlank() && !href.equals(a.text())) {
                a.appendText(" (" + href.replaceFirst("^mailto:", "") + ")");
            }
        });
        doc.select("br").before("\\n");
        doc.select("div, p").before("\\n");
        doc.select("li").prepend("\\n- ");
        return doc.text()
                .replace("\\n", "\n")
                .replaceAll("[ \\t]*\\n[ \\t]*", "\n")
                .replaceAll("\n{3,}", "\n\n")
                .strip();
    }
}
