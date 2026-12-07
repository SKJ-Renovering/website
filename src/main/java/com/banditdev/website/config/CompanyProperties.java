package com.banditdev.website.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

// Firmaets kontaktinfo fra application.properties (company.*), bruges i mail-footer
@ConfigurationProperties(prefix = "company")
public record CompanyProperties(String name, String email, String phone, String address, String website, String cvr) {
}
