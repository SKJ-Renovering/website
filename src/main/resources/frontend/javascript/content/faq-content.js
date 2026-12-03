// Tekster til "FAQ"-siden: ofte stillede spørgsmål, delt op i grupper.
// Tilføj et spørgsmål ved at lægge et nyt { q, a } ind i den rigtige gruppe.

export const FAQ_INTRO = {
    eyebrow: "FAQ",
    title: "Ofte stillede spørgsmål",
    lead: "Her har vi samlet svar på de spørgsmål, vi oftest får. Finder du ikke svaret, er du altid velkommen til at kontakte os.",
};

export const FAQ_GROUPS = [
    {
        title: "Tilbud og pris",
        items: [
            {
                q: "Koster det noget at få et tilbud?",
                a: "Nej. Tilbuddet er gratis og uforpligtende. Beskriv dit projekt i formularen, så vender vi tilbage inden for 1–2 hverdage.",
            },
            {
                q: "Får jeg en fast pris?",
                a: "Ja. Du får en fast pris, inden vi går i gang, så du ved præcis, hvad opgaven koster. Opstår der ekstraarbejde undervejs, aftaler vi det med dig først.",
            },
            {
                q: "Kommer I ud og ser på opgaven?",
                a: "Ved større opgaver kommer vi gerne ud og ser på forholdene, før vi giver en endelig pris.",
            },
        ],
    },
    {
        title: "Opgaver og arbejdsområde",
        items: [
            {
                q: "Hvilke opgaver løser I?",
                a: "Vi laver renovering og tømrerarbejde, fx terrasser, tagarbejde, vinduer og døre, gulve, køkkener og større entrepriser.",
            },
            {
                q: "Hvor arbejder I?",
                a: "Vi arbejder primært i Storkøbenhavn og Nordsjælland.",
            },
            {
                q: "Hvor lang tid går der, før I kan gå i gang?",
                a: "Det afhænger af opgaven og vores kalender. Du får en forventet tidsplan sammen med tilbuddet.",
            },
        ],
    },
    {
        title: "Under og efter projektet",
        items: [
            {
                q: "Har jeg én fast kontaktperson?",
                a: "Ja. Du har én fast kontaktperson gennem hele projektet, så du altid ved, hvem du skal ringe til.",
            },
            {
                q: "Rydder I op efter jer?",
                a: "Ja. Vi rydder op og bortskaffer affald, så du kan tage det færdige arbejde i brug med det samme.",
            },
        ],
    },
];

export const FAQ_CTA = {
    title: "Fandt du ikke svaret?",
    text: "Ring eller skriv til os, så hjælper vi dig videre.",
    buttonLabel: "Kontakt os",
    buttonHref: "/kontakt",
};
