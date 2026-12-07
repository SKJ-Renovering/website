// Kundens felter (navn, e-mail, telefon, beskrivelse), som både tilbudsformularen
// (components/request-form.js) og redigér-pop-uppen i indbakken (views/dashboard.js) bruger.
// Reglerne (maxlength, pattern) skal passe med valideringen på serveren - ret dem kun her.

// Navnene på felterne - samme som name-attributterne og felterne i DTO'en
export const CUSTOMER_FIELDS = [
    "customerFirstName",
    "customerLastName",
    "customerEmail",
    "customerPhoneNumber",
    "requestBody"
];

// Fejlbeskeder ved afsendelse
export const FORM_MESSAGES = {
    invalid: "Nogle felter er ikke udfyldt korrekt. Tjek dem og prøv igen.",
    failed: "Noget gik galt. Prøv venligst igen senere."
};

// autocomplete: lad browseren foreslå kundens egne oplysninger (kun i kundens formular)
// autofocus: sæt fokus i Fornavn, når formularen åbnes
export function customerFieldsMarkup({ autocomplete = false, autofocus = false, descriptionLabel = "Beskriv opgaven" } = {}) {
    const ac = (value) => autocomplete ? ` autocomplete="${value}"` : "";
    return `
                    <div class="request-form__row">
                        <label>Fornavn
                            <input name="customerFirstName" required maxlength="100"${ac("given-name")}${autofocus ? " autofocus" : ""}>
                        </label>
                        <label>Efternavn
                            <input name="customerLastName" required maxlength="100"${ac("family-name")}>
                        </label>
                    </div>
                    <div class="request-form__row">
                        <label>E-mail
                            <input type="email" name="customerEmail" required maxlength="254"${ac("email")}>
                        </label>
                        <label>Telefon (valgfrit)
                            <input type="tel" name="customerPhoneNumber" maxlength="30"${ac("tel")} pattern="\\+?[0-9 ]+">
                        </label>
                    </div>
                    <label>${descriptionLabel}
                        <textarea name="requestBody" rows="6" required maxlength="5000"></textarea>
                    </label>`;
}
