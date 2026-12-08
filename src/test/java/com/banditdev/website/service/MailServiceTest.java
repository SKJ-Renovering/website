package com.banditdev.website.service;

import com.banditdev.website.config.CompanyProperties;
import com.banditdev.website.model.Request;
import jakarta.mail.Message;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import com.banditdev.website.exception.MailDeliveryException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.thymeleaf.spring6.SpringTemplateEngine;
import org.thymeleaf.templatemode.TemplateMode;
import org.thymeleaf.templateresolver.ClassLoaderTemplateResolver;

import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

// Unit-test af bekræftelsesmailen. JavaMailSender er mocket, så der sendes ingen rigtig mail.
class MailServiceTest {

    private JavaMailSender mailSender;
    private MailService mailService;

    @BeforeEach
    void setUp() {
        mailSender = mock(JavaMailSender.class);
        when(mailSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));

        ClassLoaderTemplateResolver resolver = new ClassLoaderTemplateResolver();
        resolver.setPrefix("templates/");
        resolver.setSuffix(".html");
        resolver.setTemplateMode(TemplateMode.HTML);
        resolver.setCharacterEncoding("UTF-8");
        SpringTemplateEngine templateEngine = new SpringTemplateEngine(); // samme motor som Spring Boot bruger
        templateEngine.setTemplateResolver(resolver);

        CompanyProperties company = new CompanyProperties("SKJ Renovering", "firma@example.com",
                "91 30 93 51", "Testvej 1, Koebenhavn", "https://example.com", "30201774");

        mailService = new MailService(mailSender, templateEngine, company, "noreply@example.com");
    }

    private Request request(String body) {
        return new Request(body, "Anna", "Hansen", "anna@mail.dk", "12345678");
    }

    private MimeMessage sentMessage() {
        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender).send(captor.capture());
        return captor.getValue();
    }

    @Test
    void sendRequestConfirmation_sendsToCustomerFromNoReply() throws Exception {
        mailService.sendRequestConfirmation(request("Jeg vil have en ny terrasse"));

        MimeMessage message = sentMessage();
        assertThat(message.getRecipients(Message.RecipientType.TO))
                .extracting(a -> ((InternetAddress) a).getAddress())
                .containsExactly("anna@mail.dk");
        InternetAddress from = (InternetAddress) message.getFrom()[0];
        assertThat(from.getAddress()).isEqualTo("noreply@example.com");
        assertThat(from.getPersonal()).isEqualTo("SKJ Renovering");
        assertThat(message.getSubject()).contains("Vi har modtaget din henvendelse");
    }

    @Test
    void sendLoginReminder_sendsToEmployeeWithUnreadCount() throws Exception {
        com.banditdev.website.model.Employee employee = new com.banditdev.website.model.Employee(
                "anna", "pw", "Anna", "Hansen", "12345678", "anna@firma.dk");

        mailService.sendLoginReminder(employee, 3);

        MimeMessage message = sentMessage();
        assertThat(message.getRecipients(Message.RecipientType.TO))
                .extracting(a -> ((InternetAddress) a).getAddress())
                .containsExactly("anna@firma.dk");
        assertThat(message.getSubject()).contains("3 ulæste henvendelser");
        assertThat((String) message.getContent()).contains("Anna").contains("3");
    }

    @Test
    void sendReply_sendsToCustomerWithReplyToCompanyAndInlineLogo() throws Exception {
        mailService.sendReply(request("Terrasse"), "Vedr. din terrasse",
                "<div>Hej Anna,</div><div><br></div><div>Vi kan komme på <b>tirsdag</b>.</div>");

        MimeMessage message = sentMessage();
        assertThat(message.getRecipients(Message.RecipientType.TO))
                .extracting(a -> ((InternetAddress) a).getAddress())
                .containsExactly("anna@mail.dk");
        assertThat(((InternetAddress) message.getReplyTo()[0]).getAddress()).isEqualTo("firma@example.com");
        assertThat(message.getSubject()).isEqualTo("Vedr. din terrasse");

        message.saveChanges();
        java.io.ByteArrayOutputStream raw = new java.io.ByteArrayOutputStream();
        message.writeTo(raw);
        String mime = raw.toString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(mime).contains("cid:" + MailService.LOGO_CID).contains("Content-ID: <" + MailService.LOGO_CID + ">");
    }

    @Test
    void sendReply_mailServerFails_throwsMailDeliveryException() {
        doThrow(new MailSendException("nede")).when(mailSender).send(any(MimeMessage.class));

        org.junit.jupiter.api.Assertions.assertThrows(MailDeliveryException.class,
                () -> mailService.sendReply(request("x"), "Emne", "Tekst"));
    }

    @Test
    void renderReply_insertsFormattedBodyAndShowsLogoAndFooter() {
        String html = mailService.renderReply(request("x"), "Emne", "<div>Hej <b>Anna</b></div>",
                "/frontend/images/mail-logo.png");

        assertThat(html).contains("<div>Hej <b>Anna</b></div>")
                .contains("src=\"/frontend/images/mail-logo.png\"")
                .contains("CVR");
    }

    @Test
    void sendRequestConfirmation_hasNoLogo() throws Exception {
        mailService.sendRequestConfirmation(request("x"));

        assertThat((String) sentMessage().getContent()).doesNotContain("<img");
    }
}
