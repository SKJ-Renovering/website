package com.banditdev.website.service;

import com.banditdev.website.config.CompanyProperties;
import com.banditdev.website.exception.MailDeliveryException;
import com.banditdev.website.model.Request;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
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

    // ---- Svar til kunden fra indbakken ----

    // Logoet i bunden af svar-mails. Samme fil bruges i mailen (vedhæftet inline) og i forhåndsvisningen.
    static final String LOGO_CID = "skj-logo";
    private static final String LOGO_CLASSPATH = "frontend/images/mail-logo.png";
    public static final String LOGO_PREVIEW_URL = "/frontend/images/mail-logo.png";

    // Afsenderen som den står i mailen, fx "SKJ Renovering <noreply@...>"
    public String fromLabel() {
        return company.name() + " <" + fromAddress + ">";
    }

    // Bygger svar-mailen som HTML. logoSrc er "cid:..." i den rigtige mail og en almindelig URL i forhåndsvisningen,
    // så forhåndsvisningen viser præcis den samme skabelon som kunden får.
    // bodyHtml skal være renset med ReplyHtml.clean() (det gør RequestService), da skabelonen indsætter den som HTML.
    public String renderReply(Request request, String subject, String bodyHtml, String logoSrc) {
        Context ctx = new Context();
        ctx.setVariable("request", request);
        ctx.setVariable("subject", subject);
        ctx.setVariable("body", bodyHtml);
        ctx.setVariable("company", company);
        ctx.setVariable("logoSrc", logoSrc);
        return templateEngine.process("mail/request-reply", ctx);
    }

    // Sender svaret med det samme (ikke @Async), så en fejl kan vises for medarbejderen.
    // Kundens svar på mailen går til firmaets mail (Reply-To), ikke til noreply-kontoen.
    public void sendReply(Request request, String subject, String bodyHtml) {
        String html = renderReply(request, subject, bodyHtml, "cid:" + LOGO_CID);
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(fromAddress, company.name());
            helper.setTo(request.getCustomerEmail());
            if (company.email() != null && !company.email().isBlank()) {
                helper.setReplyTo(company.email());
            }
            helper.setSubject(subject);
            helper.setText(plainTextReply(bodyHtml), html); // tekstudgave til mailprogrammer uden HTML
            helper.addInline(LOGO_CID, new ClassPathResource(LOGO_CLASSPATH), "image/png"); // skal komme efter setText
            mailSender.send(message);
        } catch (MessagingException | MailException | java.io.UnsupportedEncodingException e) {
            throw new MailDeliveryException("Kunne ikke sende svar på forespørgsel #" + request.getRequestId(), e);
        }
    }

    private String plainTextReply(String bodyHtml) {
        return ReplyHtml.toPlainText(bodyHtml) + "\n\n--\n" + company.name() + "\n" + company.address()
                + "\nTlf: " + company.phone() + " · " + company.email()
                + "\nCVR: " + company.cvr();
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
