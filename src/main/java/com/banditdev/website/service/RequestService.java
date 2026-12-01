package com.banditdev.website.service;

import com.banditdev.website.DTO.RequestDTO;
import com.banditdev.website.DTO.RequestResponseDTO;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.model.ArchivedRequest;
import com.banditdev.website.model.Request;
import com.banditdev.website.repository.ArchivedRequestRepository;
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

    public RequestService(RequestRepository requestRepository, RequestValidator requestValidator, ArchivedRequestRepository archivedRequestRepository) {
        this.requestRepository = requestRepository;
        this.requestValidator = requestValidator;
        this.archivedRequestRepository = archivedRequestRepository;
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

    @Transactional
    public void setReadStatus(Long id, boolean isRead) {
        Request request = requestRepository.findById(id)
                .orElseThrow(() -> new RequestNotFoundException(id));
        request.setIsRead(isRead);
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
                request.getRequestId()
        );

        archivedRequestRepository.save(archivedRequest);
        requestRepository.deleteById(request.getRequestId());
    }
}
