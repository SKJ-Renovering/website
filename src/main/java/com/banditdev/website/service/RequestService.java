package com.banditdev.website.service;

import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.DTO.RequestResponseDTO;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.model.ArchivedRequest;
import com.banditdev.website.model.Request;
import com.banditdev.website.repository.ArchivedRequestRepository;
import com.banditdev.website.repository.EmployeeRepository;
import com.banditdev.website.repository.RequestRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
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

    public List<Request> getRequestsByIsRepliedFalseOrderByDateTimeReceivedDesc() {
        return requestRepository.findByIsRepliedFalseOrderByDateTimeReceivedDesc();
    }

    public Optional<Request> getRequestById(Long id) {
        return requestRepository.findById(id);
    }

    // Læst: gemmer hvilken medarbejder der læste den (employeeId må være null, så længe der ikke er login),
    // og første gang også tidspunktet i dateTimeFirstRead.
    // Ulæst: fjerner medarbejderen og dateTimeFirstRead igen, og employeeId bliver ikke brugt.
    @Transactional
    public void setReadStatus(Long id, boolean isRead, Long employeeId) {
        Request request = requestRepository.findById(id)
                .orElseThrow(() -> new RequestNotFoundException(id));

        if (isRead && employeeId != null && !employeeRepository.existsById(employeeId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Employee " + employeeId + " not found");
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
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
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

    @Transactional
    public void archiveRequest(Request request, Long employeeId) {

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

        archivedRequestRepository.save(archivedRequest);
        requestRepository.deleteById(request.getRequestId());
    }
}
