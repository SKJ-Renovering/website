package com.banditdev.website.service;

import com.banditdev.website.config.CompanyProperties;
import com.banditdev.website.model.Request;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.nio.charset.StandardCharsets;

@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;
    private final CompanyProperties company;
    private final String fromAddress; // Gmail-kontoen der sender (MAIL_USERNAME)

    public MailService(JavaMailSender mailSender, TemplateEngine templateEngine, CompanyProperties company,
                       @Value("${spring.mail.username}") String fromAddress) {
        this.mailSender = mailSender;
        this.templateEngine = templateEngine;
        this.company = company;
        this.fromAddress = fromAddress;
    }

    // Sendes i baggrunden
    @Async
    public void sendRequestConfirmation(Request request) {
        Context ctx = new Context();
        ctx.setVariable("request", request);
        ctx.setVariable("company", company);

        String html = templateEngine.process("mail/request-confirmation", ctx);
        send(request.getCustomerEmail(), "Vi har modtaget din henvendelse - " + company.name(), html);
    }

    // Påmindelse til medarbejder om ulæste henvendelser efter 24 timer uden login
    @Async
    public void sendLoginReminder(com.banditdev.website.model.Employee employee, long unreadCount) {
        Context ctx = new Context();
        ctx.setVariable("employee", employee);
        ctx.setVariable("unreadCount", unreadCount);
        ctx.setVariable("company", company);

        String html = templateEngine.process("mail/login-reminder", ctx);
        send(employee.getEmployeeMail(), "Du har " + unreadCount + " ulæste henvendelser - " + company.name(), html);
    }

    private void send(String to, String subject, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(fromAddress, company.name());
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
        } catch (MessagingException | MailException | java.io.UnsupportedEncodingException e) {
            // Henvendelsen er allerede gemt
            log.error("Kunne ikke sende mail til {}", to, e);
        }
    }
}
