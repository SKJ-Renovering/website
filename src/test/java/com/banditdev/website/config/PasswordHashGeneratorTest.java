package com.banditdev.website.config;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertTrue;

// Værktøj til at lave BCrypt-hashes til database.sql: skriv adgangskoden i PASSWORD, kør testen og kopiér linjen fra konsollen.
// Hashen er forskellig hver gang på grund af tilfældigt salt, men passer stadig til samme adgangskode.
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
