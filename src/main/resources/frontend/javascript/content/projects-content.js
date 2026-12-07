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
        title: "Nyt sommerhus med sort facade",
        category: "Nybygning",
        summary: "Et nyt sommerhus bygget fra bunden, med sort træfacade, store glaspartier og terrasse i lyst træ.",
        description: "Vi har bygget et nyt sommerhus fra skelet til færdigt hus. Huset står med sort træbeklædning, store glaspartier og en terrasse rundt om, og indenfor er der lyst og åbent med synlige bjælker i loftet.",
        images: [
            { src: "/frontend/images/nyt-sommerhus-1.jpg", width: 1440, height: 1920, alt: "Skelet og spær til nyt sommerhus under opførelse" },
            { src: "/frontend/images/nyt-sommerhus-2.jpg", width: 1440, height: 1920, alt: "Nyt sommerhus med sort træfacade og terrasse i træ" },
            { src: "/frontend/images/nyt-sommerhus-3.jpg", width: 1440, height: 1920, alt: "Sommerhus med sort facade og store glaspartier mod haven" },
            { src: "/frontend/images/nyt-sommerhus-4.jpg", width: 1920, height: 1440, alt: "Sort sommerhus med ny terrasse i lyst træ" },
            { src: "/frontend/images/nyt-sommerhus-5.jpg", width: 1440, height: 1920, alt: "Lyst køkken-alrum med synlige bjælker i loftet" },
            { src: "/frontend/images/nyt-sommerhus-6.jpg", width: 1440, height: 1920, alt: "Annekshus med sort facade og terrassegulv i træ" },
        ],
    },
    {
        title: "Tilbygning i træ",
        category: "Tilbygning",
        summary: "En ny tilbygning i træ, fra skelet til lukket bygning med sort facade.",
        description: "Vi har bygget en tilbygning i træ. Billederne viser byggeriet fra rejsning af skelettet til den lukkede bygning med sort træbeklædning og store glaspartier.",
        images: [
            { src: "/frontend/images/tilbygning-1.jpg", width: 1536, height: 2048, alt: "Tømrere rejser træskelettet til en ny tilbygning" },
            { src: "/frontend/images/tilbygning-2.jpg", width: 1440, height: 1920, alt: "Tilbygning med sort træfacade og store glaspartier" },
            { src: "/frontend/images/tilbygning-3.jpg", width: 1440, height: 1920, alt: "Træskelet til tilbygning i solnedgang" },
        ],
    },
    {
        title: "Terrasse med indbyggede plantekasser",
        category: "Terrasser",
        summary: "Ny terrasse i hårdttræ med plantekasser og trin ned til haven.",
        description: "Vi har bygget en ny terrasse i hårdttræ ved en ældre villa. Terrassen har indbyggede plantekasser og trin, så den går naturligt over i haven.",
        images: [
            { src: "/frontend/images/terrasse-1.jpg", width: 1536, height: 2048, alt: "Ny terrasse i hårdttræ ud for store sprossede vinduer" },
            { src: "/frontend/images/terrasse-2.jpg", width: 1536, height: 2048, alt: "Terrasse i hårdttræ med plantekasser, set ovenfra" },
            { src: "/frontend/images/terrasse-3.jpg", width: 1536, height: 2048, alt: "Terrasse med plantekasser og trin ned til græsplænen" },
        ],
    },
    {
        title: "Tagterrasse og tagarbejde",
        category: "Tag & tagterrasser",
        summary: "Nyt terrassegulv på et stort tag og udskiftning af lægter på et tegltag.",
        description: "Vi har lagt nyt terrassegulv på en stor tagterrasse med udsigt over havnen og skiftet lægter og undertag på et tegltag. Arbejdet er udført i både sol og tåge.",
        images: [
            { src: "/frontend/images/tag-1.jpg", width: 1536, height: 2048, alt: "Nye lægter og undertag på et tegltag under renovering" },
            { src: "/frontend/images/tag-2.jpg", width: 1536, height: 2048, alt: "Tømrer saver brædder på en tagterrasse med udsigt over havnen" },
            { src: "/frontend/images/tag-3.jpg", width: 1440, height: 1920, alt: "Nyt terrassegulv på tagterrasse i tåge" },
            { src: "/frontend/images/tag-4.jpg", width: 1440, height: 1920, alt: "Materialer og nyt terrassegulv på stor tagterrasse" },
            { src: "/frontend/images/tag-5.jpg", width: 1440, height: 1920, alt: "Tagterrasse med nye terrassebrædder" },
        ],
    },
    {
        title: "Sommerhus med stor terrasse",
        category: "Terrasser",
        summary: "Stor terrasse i træ rundt om et sort sommerhus.",
        description: "Vi har bygget en stor terrasse rundt om et sommerhus med sort træfacade, så der er plads til både spisebord, liggestole og ophold i solen.",
        images: [
            { src: "/frontend/images/sommerhus-1.jpg", width: 2048, height: 1365, alt: "Sort sommerhus med stor træterrasse og havemøbler" },
        ],
    },
    {
        title: "Nyt plankegulv på loftet",
        category: "Gulve",
        summary: "Nyt lyst plankegulv på et stort loftsrum med gamle bjælker.",
        description: "Vi har lagt nyt plankegulv på et stort loftsrum. Det lyse gulv står flot sammen med de gamle, synlige bjælker og skråvinduerne.",
        images: [
            { src: "/frontend/images/gulv-1.jpg", width: 1440, height: 1920, alt: "Lyst plankegulv på loftsrum med gamle træbjælker" },
            { src: "/frontend/images/gulv-2.jpg", width: 1440, height: 1920, alt: "Langt loftsrum med nyt plankegulv og skråvinduer" },
        ],
    },
    {
        title: "Nyt loft i erhvervslokale",
        category: "Lofter",
        summary: "Nyt nedhængt loft med træskelet og akustikplader i et stort erhvervslokale.",
        description: "Vi har bygget et nyt nedhængt loft i et stort erhvervslokale. Billederne viser arbejdet med træskelet, installationer og montering af loftsplader.",
        images: [
            { src: "/frontend/images/loft-1.jpg", width: 1440, height: 1920, alt: "Erhvervslokale med nyt nedhængt loft under montering" },
            { src: "/frontend/images/loft-2.jpg", width: 1440, height: 1920, alt: "Træskelet til nyt loft i erhvervslokale" },
            { src: "/frontend/images/loft-3.jpg", width: 1440, height: 1920, alt: "Loftskonstruktion med lægter og plader set nedefra" },
            { src: "/frontend/images/loft-4.jpg", width: 1440, height: 1920, alt: "Nyt loft med akustikplader under montering" },
        ],
    },
    {
        title: "Vinduesparti med glasgulv",
        category: "Vinduer",
        summary: "Højt sprosset vinduesparti med glasgulv og nyt egetræsgulv.",
        description: "Vi har lavet et højt vinduesparti med et glasgulv, så lyset kan komme ned til etagen nedenunder. Rundt om er der lagt nyt gulv i egetræ.",
        images: [
            { src: "/frontend/images/windows-1.jpg", width: 1440, height: 1920, alt: "Glasgulv foran højt sprosset vindue med udsigt til gården" },
            { src: "/frontend/images/windows-2.jpg", width: 1440, height: 1920, alt: "Vinduesparti med glasgulv og egetræsgulv" },
            { src: "/frontend/images/windows-3.jpg", width: 1440, height: 1920, alt: "Højt sprosset vindue med glasgulv og nyt egetræsgulv" },
        ],
    },
    {
        title: "Butiksinventar i Illum",
        category: "Butiksindretning",
        summary: "Indretning af butiksareal i Illum med reoler, skranker og udstillingsmøbler.",
        description: "Vi har været med til at indrette et butiksareal i Illum. Opgaven omfattede montering af reoler, skranker og udstillingsmøbler.",
        images: [
            { src: "/frontend/images/illum-1.jpg", width: 1536, height: 2048, alt: "Butiksareal i Illum med reoler og rund skranke" },
            { src: "/frontend/images/illum-2.jpg", width: 1536, height: 2048, alt: "Orange udstillingsmøbler i butiksareal i Illum" },
        ],
    },
    {
        title: "Butiksindretning for Prada",
        category: "Butiksindretning",
        summary: "Montering af butiksinventar, hylder og skranker til Prada.",
        description: "Vi har udført butiksindretning for Prada, med montering af vinduesudstilling, hylder i træ og skranker i butikken.",
        images: [
            { src: "/frontend/images/prada-1.jpg", width: 1536, height: 2048, alt: "Vinduesudstilling for Prada under opsætning" },
            { src: "/frontend/images/prada-2.jpg", width: 1536, height: 2048, alt: "Tømrere monterer hylder i træ i butik" },
            { src: "/frontend/images/prada-3.jpg", width: 1536, height: 2048, alt: "Færdig butiksindretning med hylder og marmorskranker" },
            { src: "/frontend/images/prada-4.jpg", width: 1536, height: 2048, alt: "Tømrer gør rent efter montering af butiksinventar" },
        ],
    },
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
