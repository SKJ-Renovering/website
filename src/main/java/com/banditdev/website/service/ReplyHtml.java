package com.banditdev.website.service;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.safety.Safelist;

// Renser svar-HTML fra browseren, før den vises, sendes eller gemmes.
// Kun almindelig tekstformatering og links bliver tilbage; scripts, styles, billeder og attributter som onclick fjernes.
public final class ReplyHtml {

    private static final Safelist ALLOWED = new Safelist()
            .addTags("b", "strong", "i", "em", "u", "ul", "ol", "li", "p", "div", "br", "a")
            .addAttributes("a", "href")
            .addProtocols("a", "href", "http", "https", "mailto")
            .addEnforcedAttribute("a", "rel", "noopener noreferrer")
            // Farven skal stå på selve linket, da mange mailprogrammer ignorerer <style>
            .addEnforcedAttribute("a", "style", "color:#2F7D5B;");

    // Uden prettyPrint, så jsoup ikke tilføjer linjeskift og indrykning
    private static final Document.OutputSettings OUTPUT = new Document.OutputSettings().prettyPrint(false);

    private ReplyHtml() {
    }

    public static String clean(String html) {
        if (html == null) {
            return "";
        }
        return Jsoup.clean(html, "", ALLOWED, OUTPUT).strip();
    }

    // Bruges til at tjekke, at svaret ikke er tomt, og til længdegrænsen
    public static String visibleText(String html) {
        return Jsoup.parse(html == null ? "" : html).text().strip();
    }

    // Tekstudgaven til mailprogrammer uden HTML. Links får adressen i parentes.
    // text() fjerner alle linjeskift, så de markeres først som "\\n" og laves om til rigtige linjeskift til sidst.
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
