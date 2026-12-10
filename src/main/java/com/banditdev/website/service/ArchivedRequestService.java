package com.banditdev.website.service;

import com.banditdev.website.DTO.ArchivedRequestDTO;
import com.banditdev.website.DTO.NoteDTO;
import com.banditdev.website.exception.RequestNotFoundException;
import com.banditdev.website.model.ArchivedRequest;
import com.banditdev.website.model.Employee;
import com.banditdev.website.repository.ArchivedRequestRepository;
import com.banditdev.website.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

// Arkiverede forespørgsler. Selve forespørgslen og svaret kan kun læses; kun den interne note kan ændres.
@Service
public class ArchivedRequestService {

    private final ArchivedRequestRepository archivedRequestRepository;
    private final EmployeeRepository employeeRepository;

    public ArchivedRequestService(ArchivedRequestRepository archivedRequestRepository,
                                  EmployeeRepository employeeRepository) {
        this.archivedRequestRepository = archivedRequestRepository;
        this.employeeRepository = employeeRepository;
    }

    // Hele arkivet, nyeste svar først. Opdelingen i sider sker i frontend (views/archive.js).
    //TODO ændre dette til at bruge ManyToOne så vi kan hive navnent fra hver employee i stedet for at mappe det pr. id!
    @Transactional(readOnly = true)
    public List<ArchivedRequestDTO> getArchivedRequests() {
        List<ArchivedRequest> archived = archivedRequestRepository.findAllByOrderByDateTimeRepliedDescRequestIdDesc();

        // Henter alle medarbejdere i ét kald i stedet for ét kald per række
        Set<Long> employeeIds = archived.stream()
                .map(ArchivedRequest::getEmployeeId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, String> namesById = employeeRepository.findAllById(employeeIds).stream()
                .collect(Collectors.toMap(Employee::getEmployeeId, ArchivedRequestService::fullName));

        return archived.stream()
                .map(a -> ArchivedRequestDTO.from(a, namesById.get(a.getEmployeeId())))
                .toList();
    }

    // Gemmer den interne note på en arkiveret forespørgsel. Samme regler som i indbakken (RequestService.cleanNote).
    @Transactional
    public void updateNote(Long archivedRequestId, NoteDTO dto) {
        String note = RequestService.cleanNote(dto);
        ArchivedRequest archived = archivedRequestRepository.findById(archivedRequestId)
                .orElseThrow(() -> new RequestNotFoundException(archivedRequestId));
        archived.setNote(note);
    }

    private static String fullName(Employee employee) {
        return employee.getEmployeeFirstName() + " " + employee.getEmployeeLastName();
    }
}
