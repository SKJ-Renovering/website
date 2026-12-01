// Fælles indhold til alle offentlige sider: firmaoplysninger, menu, header og footer.
// Ret her, så ændres det på alle sider på én gang.

export const COMPANY = {
    name: "SKJ renovering",
    phone: "+45 91 30 93 51",
    phoneHref: "tel:+4591309351",
    email: "nicholaiboggild@gmail.com",
    street: "Julius Thomsens Plads 4, kl. tv",
    city: "København",
    cvr: "30201774",
    hours: "Mandag – søndag kl. 08:00–17:00",
    areas: "Storkøbenhavn og Nordsjælland",
};

export const LOGO_LIGHT = "/frontend/images/logo-banner-light.svg"; // til mørk baggrund (header og footer)

// Menupunkter. Hver side skal også have en rute i router.js og en sti i RoutingController.
export const NAV_LINKS = [
    { label: "Forside", href: "/" },
    { label: "Om os", href: "#" }, // TODO: siden er ikke lavet endnu - skift til "/om-os"
    { label: "FAQ", href: "#" }, // TODO: siden er ikke lavet endnu - skift til "/faq"
    { label: "Kontakt", href: "/kontakt" },
];

export const HEADER = {
    buttonLabel: "Få et tilbud",
};

export const FOOTER = {
    text: `Familieejet tømrervirksomhed med over 30 års erfaring. Vi hjælper med renovering og tømrerarbejde i ${COMPANY.areas}.`,
};
