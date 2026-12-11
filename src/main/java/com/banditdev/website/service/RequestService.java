package com.banditdev.website.service;

import com.banditdev.website.DTO.InboxRequestDTO;
import com.banditdev.website.DTO.NoteDTO;
import com.banditdev.website.DTO.ReplyDTO;
import com.banditdev.website.DTO.ReplyPreviewDTO;
import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.DTO.RequestResponseDTO;
import com.banditdev.website.exception.InvalidRequestException;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.model.ArchivedRequest;
import com.banditdev.website.model.Request;
import com.banditdev.website.repository.ArchivedRequestRepository;
import com.banditdev.website.repository.EmployeeRepository;
import com.banditdev.website.repository.RequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.banditdev.website.exception.EmployeeNotFoundException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Service
public class RequestService {

    private final RequestRepository requestRepository;
    private final RequestValidator requestValidator;
    private final ArchivedRequestRepository archivedRequestRepository;
    private final EmployeeRepository employeeRepository;
    private final MailService mailService;

    public RequestService(RequestRepository requestRepository, RequestValidator requestValidator,
                          ArchivedRequestRepository archivedRequestRepository, EmployeeRepository employeeRepository,
                          MailService mailService) {
        this.requestRepository = requestRepository;
        this.requestValidator = requestValidator;
        this.archivedRequestRepository = archivedRequestRepository;
        this.employeeRepository = employeeRepository;
        this.mailService = mailService;
    }

    public List<Request> getAllRequests() {
        return requestRepository.findAll();
    }

    // Indbakken: alle forespørgsler der ikke er besvaret endnu, nyeste først.
    // Sendes som InboxRequestDTO, så entity'en ikke er en del af HTTP-kontrakten.
    @Transactional(readOnly = true)
    public List<InboxRequestDTO> getInboxRequests() {
        return requestRepository.findAllByOrderByDateTimeReceivedDesc().stream()
                .map(InboxRequestDTO::from)
                .toList();
    }

    public Optional<Request> getRequestById(Long id) {
        return requestRepository.findById(id);
    }

    // Læst: gemmer hvilken medarbejder der læste den (den indloggede, se EmployeeController),
    // og første gang også tidspunktet i dateTimeFirstRead.
    // Ulæst: fjerner medarbejderen og dateTimeFirstRead igen, og employeeId bliver ikke brugt.
    @Transactional
    public void setReadStatus(Long id, boolean isRead, Long employeeId) {
        Request request = requestRepository.findById(id)
                .orElseThrow(() -> new RequestNotFoundException(id));

        if (isRead && employeeId != null && !employeeRepository.existsById(employeeId)) {
            throw new EmployeeNotFoundException(employeeId);
        }

        request.setIsRead(isRead);
        request.setLastReadByEmployeeId(isRead ? employeeId : null);
        if (isRead) {
            request.markFirstReadIfUnset(LocalDateTime.now());
        } else {
            request.clearFirstRead();
        }
    }

    @Transactional
    public RequestResponseDTO createRequest(RequestDTO dto) {
        requestValidator.validate(dto);

        Request request = new Request(
                trimOrNull(dto.requestBody()),
                trimOrNull(dto.customerFirstName()),
                trimOrNull(dto.customerLastName()),
                normalizeEmail(dto.customerEmail()),
                trimOrNull(dto.customerPhoneNumber())
        );
        Request saved = requestRepository.save(request);
        mailService.sendRequestConfirmation(saved); // bekræftelsesmail til kunden
        return RequestResponseDTO.from(saved);
    }

    @Transactional
    public void updateRequest(Long id, RequestDTO dto) {
        requestValidator.validate(dto);

        Request request = requestRepository.findById(id)
                .orElseThrow(() -> new RequestNotFoundException(id));
        request.setCustomerFirstName(trimOrNull(dto.customerFirstName()));
        request.setCustomerLastName(trimOrNull(dto.customerLastName()));
        request.setCustomerEmail(normalizeEmail(dto.customerEmail()));
        request.setCustomerPhoneNumber(trimOrNull(dto.customerPhoneNumber()));
        request.setRequestBody(trimOrNull(dto.requestBody()));
    }

    @Transactional
    public void deleteRequestById(Long id) {
        if (!requestRepository.existsById(id)) {
            throw new RequestNotFoundException(id);
        }
        requestRepository.deleteById(id);
    }

    private static String trimOrNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String normalizeEmail(String email) {
        String trimmed = trimOrNull(email);
        return trimmed == null ? null : trimmed.toLowerCase(Locale.ROOT); // Locale.ROOT avoids locale-specific case rules (e.g. Turkish dotless i)
    }

    // ---- Intern note ----

    static final int MAX_NOTE_LENGTH = 5_000;

    // Gemmer noten, som den står i feltet (gemmes automatisk fra dashboardet, mens man skriver).
    @Transactional
    public void updateNote(Long id, NoteDTO dto) {
        String note = cleanNote(dto);
        Request request = requestRepository.findById(id)
                .orElseThrow(() -> new RequestNotFoundException(id));
        request.setNote(note);
    }

    // Fælles regler for noten i indbakken og i arkivet (se ArchivedRequestService.updateNote).
    // Kun mellemrum og linjeskift tæller som tom, og en tom note bliver null (= ingen note).
    static String cleanNote(NoteDTO dto) {
        if (dto == null) {
            throw new InvalidRequestException(Map.of("request", "Request body is missing"));
        }
        String note = dto.note();
        if (note != null && note.length() > MAX_NOTE_LENGTH) {
            throw new InvalidRequestException(Map.of("note", "Must be at most " + MAX_NOTE_LENGTH + " characters"));
        }
        return note == null || note.isBlank() ? null : note;
    }

    // ---- Svar til kunden ----

    static final int MAX_REPLY_SUBJECT_LENGTH = 200;
    // Grænsen for den synlige tekst i svaret
    static final int MAX_REPLY_BODY_LENGTH = 10_000;
    // Grænsen for HTML'en inkl. tags, så den altid kan være i reply_body (TEXT, 65.535 bytes i MySQL)
    static final int MAX_REPLY_HTML_LENGTH = 15_000;

    // Viser mailen præcis som den bliver sendt (samme skabelon), uden at sende eller gemme noget
    @Transactional(readOnly = true)
    public ReplyPreviewDTO previewReply(Long id, ReplyDTO dto) {
        Request request = requestRepository.findById(id)
                .orElseThrow(() -> new RequestNotFoundException(id));
        ReplyDTO reply = validateReply(dto);

        String html = mailService.renderReply(request, reply.subject(), reply.body(), MailService.LOGO_PREVIEW_URL);
        return new ReplyPreviewDTO(mailService.fromLabel(), request.getCustomerEmail(), reply.subject(), html);
    }

    // Arkiverer forespørgslen med svaret og sender mailen. Fejler afsendelsen, kastes MailDeliveryException,
    // og transaktionen rulles tilbage, så forespørgslen bliver liggende i indbakken.
    // employeeId er den indloggede medarbejder (se EmployeeController) og gemmes som "Besvaret af".
    @Transactional
    public void replyToRequest(Long id, ReplyDTO dto, Long employeeId) {
        Request request = requestRepository.findById(id)
                .orElseThrow(() -> new RequestNotFoundException(id));
        ReplyDTO reply = validateReply(dto);

        if (employeeId != null && !employeeRepository.existsById(employeeId)) {
            throw new EmployeeNotFoundException(employeeId);
        }

        archiveRequest(request, employeeId, reply.subject(), reply.body());
        mailService.sendReply(request, reply.subject(), reply.body()); // sidst, så en fejl ruller arkiveringen tilbage
    }

    // Returnerer emnet uden tomme kanter og svaret som renset HTML (se ReplyHtml).
    // Det rensede svar er det, der vises, sendes og gemmes. Browserens HTML bruges aldrig direkte.
    private ReplyDTO validateReply(ReplyDTO dto) {
        if (dto == null) {
            throw new InvalidRequestException(Map.of("request", "Request body is missing"));
        }
        String subject = trimOrNull(dto.subject());
        String body = ReplyHtml.clean(dto.body());
        String visibleText = ReplyHtml.visibleText(body);

        Map<String, String> errors = new LinkedHashMap<>();
        if (subject == null) {
            errors.put("subject", "This field is required");
        } else if (subject.length() > MAX_REPLY_SUBJECT_LENGTH) {
            errors.put("subject", "Must be at most " + MAX_REPLY_SUBJECT_LENGTH + " characters");
        }
        if (visibleText.isEmpty()) {
            errors.put("body", "This field is required");
        } else if (visibleText.length() > MAX_REPLY_BODY_LENGTH || body.length() > MAX_REPLY_HTML_LENGTH) {
            errors.put("body", "Must be at most " + MAX_REPLY_BODY_LENGTH + " characters");
        }
        if (!errors.isEmpty()) {
            throw new InvalidRequestException(errors);
        }
        return new ReplyDTO(subject, body);
    }

    @Transactional
    public void archiveRequest(Request request, Long employeeId) {
        archiveRequest(request, employeeId, null, null);
    }

    @Transactional
    public void archiveRequest(Request request, Long employeeId, String replySubject, String replyBody) {

        ArchivedRequest archivedRequest = new ArchivedRequest (
                employeeId,
                LocalDateTime.now(),
                request.getDateTimeReceived(),
                request.getCustomerPhoneNumber(),
                request.getCustomerEmail(),
                request.getCustomerLastName(),
                request.getCustomerFirstName(),
                request.getRequestBody(),
                request.getRequestId(),
                request.getDateTimeFirstRead()
        );
        archivedRequest.setReply(replySubject, replyBody);
        archivedRequest.setNote(request.getNote()); // noten følger med i arkivet

        archivedRequestRepository.save(archivedRequest);
        requestRepository.deleteById(request.getRequestId());
    }
}
