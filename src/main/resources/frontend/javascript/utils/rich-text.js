// Serveren renser altid HTML'en (ReplyHtml.java). Rensningen her er en ekstra sikring, når HTML vises i
// dashboardet, fx gemte kladder, og bruger samme liste over tilladte tags.

const ALLOWED_TAGS = new Set(["B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "P", "DIV", "BR", "A"]);
// Fjernes med indhold. Andre ukendte tags pakkes ud, så teksten bevares.
const DROP_WITH_CONTENT = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "IMG", "SVG", "MATH",
    "TEMPLATE", "NOSCRIPT", "TEXTAREA", "SELECT", "BUTTON", "INPUT", "HEAD", "TITLE", "META", "LINK"]);
const SAFE_LINK = /^(https?:|mailto:)/i;

// Går træet igennem rekursivt og fjerner alle attributter undtagen et sikkert href på links
function cleanNode(node) {
    for (const child of [...node.childNodes]) {
        if (child.nodeType === Node.COMMENT_NODE) {
            child.remove();
        } else if (child.nodeType === Node.ELEMENT_NODE) {
            if (DROP_WITH_CONTENT.has(child.tagName)) {
                child.remove();
                continue;
            }
            cleanNode(child);
            if (!ALLOWED_TAGS.has(child.tagName)) {
                child.replaceWith(...child.childNodes);
                continue;
            }
            const href = child.tagName === "A" ? (child.getAttribute("href") ?? "").trim() : null;
            for (const attribute of [...child.attributes]) {
                child.removeAttribute(attribute.name);
            }
            if (href && SAFE_LINK.test(href)) {
                child.setAttribute("href", href);
                child.setAttribute("rel", "noopener noreferrer");
                child.setAttribute("target", "_blank");
            }
        }
    }
}

// DOMParser kører ikke scripts, så det er sikkert at parse HTML'en
export function sanitizeRichText(html) {
    const doc = new DOMParser().parseFromString(String(html ?? ""), "text/html");
    cleanNode(doc.body);
    return doc.body.innerHTML;
}

// Én <div> pr. linje, som editoren selv laver. Tomme linjer skal have <br>, ellers har de ingen højde.
export function textToHtml(text) {
    return String(text ?? "").split("\n").map(line => {
        const div = document.createElement("div");
        if (line === "") {
            div.appendChild(document.createElement("br"));
        } else {
            div.textContent = line;
        }
        return div.outerHTML;
    }).join("");
}

// Ældre svar og kladder er gemt som almindelig tekst
export function looksLikeHtml(value) {
    return /<[a-z][\s\S]*>/i.test(String(value ?? ""));
}
