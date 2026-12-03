// Al tekst og alle billeder til siden "Projekter" (/projekter) ligger her.
// Ret tekster og billeder her, uden at røre ved layoutet i views/projects.js.
//
// Hvert projekt har:
//   title       - projektets titel
//   category    - kort kategori, vises over titlen (fx "Terrasser")
//   summary     - kort tekst, vises under slideshowet. Højst SUMMARY_MAX_CHARS tegn (ca. 2-3 linjer);
//                 længere tekst bliver klippet med "…", så knapperne under billedet ikke flytter sig.
//   description - hele beskrivelsen, vises i detaljevisningen
//   images      - billeder til projektet. Det første billede er "forsidebilledet" i slideshowet.
//                 Hvert billede er { src, alt, width, height } (width/height = billedets pixelstørrelse).
//
// Tilføj et nyt projekt ved at kopiere et af objekterne nedenfor.
// TODO: Teksterne er eksempler skrevet ud fra billederne. Få de rigtige tekster fra SKJ.

// Maks. antal tegn i summary (kort tekst under slideshowet).
export const SUMMARY_MAX_CHARS = 180;

export const PROJECTS_INTRO = {
    title: "Se vores arbejde",
    lead: "Her kan du se et udvalg af de projekter, vi har arbejdet på. Klik på et projekt for at se flere billeder og læse mere.",
    sliderLabel: "Tidligere projekter",
};

export const PROJECT_LIST = [
    {
        title: "Ny træterrasse ved sort træhus",
        category: "Terrasser",
        summary: "Ny terrasse i varmt træ rundt om et sort træhus med store glaspartier.",
        description: "Vi har bygget en ny træterrasse rundt om huset, så der er plads til både spisebord og ophold i solen. Terrassen følger husets linjer og binder huset sammen med haven.",
        images: [
            { src: "/frontend/images/hero-1.jpg", width: 900, height: 1200, alt: "Sort træhus med nyt terrasseplankegulv i varm træfarve" },
            { src: "/frontend/images/hero-2.jpg", width: 1200, height: 900, alt: "Sort træhus med store glaspartier og træterrasse" },
            { src: "/frontend/images/hero-3.jpg", width: 900, height: 1200, alt: "Sort træhus med ny træterrasse og espalier" },
            { src: "/frontend/images/hero-4.jpg", width: 900, height: 1200, alt: "Sort træhus med lang terrasse og udsigt over haven" },
        ],
    },
    {
        title: "Nyt træhus med sort facade",
        category: "Totalentreprise",
        summary: "Et nyt træhus med sort facade og store glaspartier, her under opførelse.",
        description: "Som totalentreprise stod vi for hele byggeriet, fra fundament og råhus til facade og vinduer. Billedet viser huset, mens det er ved at blive bygget.",
        images: [
            { src: "/frontend/images/projekt-entreprise.jpg", width: 900, height: 1200, alt: "Nyt træhus med sort facade og store vinduespartier under opførelse" },
        ],
    },
    {
        title: "Terrasse i mørkt træ",
        category: "Terrasser",
        summary: "Nye terrassebrædder i mørkt træ foran en bygning med store glaspartier.",
        description: "Vi har lagt en ny terrasse i mørkt træ foran en bygning med store glaspartier. Her ses terrassen, mens brædderne bliver lagt.",
        images: [
            { src: "/frontend/images/projekt-terrasse.jpg", width: 900, height: 1200, alt: "To tømrere lægger terrassebrædder i mørkt træ foran en glasfacade" },
        ],
    },
    {
        title: "Nyt tagværk",
        category: "Tømrerarbejde & nybygning",
        summary: "Spær og tagkonstruktion til en nybygning.",
        description: "Vi har rejst spær og bygget tagkonstruktionen til en nybygning. Træet er valgt med fokus på kvalitet og holdbarhed.",
        images: [
            { src: "/frontend/images/projekt-traearbejde.jpg", width: 540, height: 360, alt: "Tømrer, der monterer spær på et nyt tagværk" },
            { src: "/frontend/images/traevaerksted-2.jpg", width: 678, height: 360, alt: "Store stabler af nysavet konstruktionstræ" },
        ],
    },
];

export const PROJECTS_CTA = {
    title: "Har du et projekt i tankerne?",
    text: "Skal du have renoveret, bygget en terrasse eller have hjælp til en anden tømreropgave? Så er du velkommen til at kontakte os.",
    buttonLabel: "Kontakt os for et tilbud",
};

// Tekster i detaljevisningen (pop-uppen med ét projekt).
export const PROJECT_DIALOG = {
    closeLabel: "Luk",
    quoteLabel: "Få et tilbud på lignende",
};
