import { renderFrontpage } from "./views/frontpage.js";
import { renderDashboard } from "./views/dashboard.js";
import { renderContact } from "./views/contact.js";
import { renderArchive } from "./views/archive.js";
import { renderOverview } from "./views/overview.js";
import { renderFaq } from "./views/faq.js";
import { renderAbout } from "./views/about.js";
import { renderProjects } from "./views/projects.js";
import { renderLogin } from "./views/login.js";
import { destroySliders } from "./components/slider.js";

// Nye stier skal også tilføjes i RoutingController, så en genindlæsning virker
const routes = [
    { path: "/", view: renderFrontpage, title: "Forside" },
    { path: "/om-os", view: renderAbout, title: "Om os" },
    { path: "/projekter", view: renderProjects, title: "Projekter" },
    { path: "/faq", view: renderFaq, title: "FAQ" },
    { path: "/kontakt", view: renderContact, title: "Kontakt" },
    { path: "/login", view: renderLogin, title: "Log ind" },
    { path: "/dashboard", view: renderDashboard, title: "Dashboard" },
    { path: "/dashboard/oversigt", view: renderOverview, title: "Oversigt" },
    { path: "/dashboard/arkiv", view: renderArchive, title: "Arkiv" },
];

const defaultPath = "/";

export function navigateTo(path) {
    const target = new URL(path, window.location.origin);
    const samePage = target.pathname === window.location.pathname;
    const sameAddress = samePage && target.search === window.location.search;

    if (!sameAddress) {
        // Samme side med andre parametre er en tilstand, ikke en ny side, så historikken erstattes
        window.history[samePage ? "replaceState" : "pushState"](null, "", path);
        window.scrollTo(0, 0);
    } else {
        // Link til den side man allerede er på, fx "Forside" i footeren
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
    }
    render();
}

// Links med data-link skifter side uden genindlæsning. Klik med modifier-taster eller midterklik
// får lov at åbne i ny fane som normalt.
function handleLinkClick(event) {
    const link = event.target.closest("a[data-link]");
    if (!link || event.defaultPrevented || event.button !== 0
        || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateTo(link.getAttribute("href"));
}

export function startRouter() {
    window.addEventListener("popstate", render);
    document.addEventListener("click", handleLinkClick);
    render();
}

async function render() {
    const app = document.getElementById("app");
    const route = routes.find(route => route.path === window.location.pathname);

    if (!route) {
        window.history.replaceState(null, "", defaultPath);
        render();
        return;
    }

    document.title = route.path === "/" ? "SKJ Renovering" : `SKJ Renovering – ${route.title}`;
    destroySliders(); // stopper timere fra forrige sides slideshows
    await route.view(app);
}
