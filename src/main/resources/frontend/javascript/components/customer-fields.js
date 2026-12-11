// Bruges af både tilbudsformularen og redigér-pop-uppen. maxlength og pattern skal passe med RequestValidator.

// Samme navne som name-attributterne og felterne i RequestDTO
export const CUSTOMER_FIELDS = [
    "customerFirstName",
    "customerLastName",
    "customerEmail",
    "customerPhoneNumber",
    "requestBody"
];

export const FORM_MESSAGES = {
    invalid: "Nogle felter er ikke udfyldt korrekt. Tjek dem og prøv igen.",
    failed: "Noget gik galt. Prøv venligst igen senere."
};

// autocomplete giver kun mening i kundens egen formular, ikke når en medarbejder redigerer
export function customerFieldsMarkup({ autocomplete = false, autofocus = false, descriptionLabel = "Beskriv opgaven" } = {}) {
    const ac = (value) => autocomplete ? ` autocomplete="${value}"` : "";
    return `
                    <div class="form__row">
                        <label>Fornavn
                            <input name="customerFirstName" required maxlength="100"${ac("given-name")}${autofocus ? " autofocus" : ""}>
                        </label>
                        <label>Efternavn
                            <input name="customerLastName" required maxlength="100"${ac("family-name")}>
                        </label>
                    </div>
                    <div class="form__row">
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
