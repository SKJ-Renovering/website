package com.banditdev.website.config;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertTrue;

// Hjælpeværktøj til at lave BCrypt-hashes til medarbejdere i database.sql.
// Skriv adgangskoden i PASSWORD, kør testen og kopiér linjen fra konsollen ind i database.sql.
// Hashen er forskellig hver gang (tilfældigt salt), men alle passer til samme adgangskode.
class PasswordHashGeneratorTest {

    private static final String PASSWORD = "123";

    @Test
    void generateBcryptHash() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        String hash = encoder.encode(PASSWORD);

        System.out.println("Til database.sql: '{bcrypt}" + hash + "'");

        assertTrue(encoder.matches(PASSWORD, hash));
    }
}
