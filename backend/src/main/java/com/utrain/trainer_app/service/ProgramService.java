package com.utrain.trainer_app.service;

import main.java.com.utrain.trainer_app.entity.Client;
import main.java.com.utrain.trainer_app.entity.Program;
import main.java.com.utrain.trainer_app.entity.Session;
import com.utrain.trainer_app.dto.ProgramListDTO;
import com.utrain.trainer_app.repository.ClientRepository;
import com.utrain.trainer_app.repository.ProgramRepository;
import com.utrain.trainer_app.repository.SessionRepository;
import com.utrain.trainer_app.util.SecurityUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.util.StringUtils;

@Service
public class ProgramService {
    
    @Autowired
    private ProgramRepository programRepository;
    
    @Autowired
    private SessionRepository sessionRepository;
    
    @Autowired
    private ClientRepository clientRepository;
    
    @Autowired
    private SecurityUtil securityUtil;
    
    private static String normalizeGoal(String goal) {
        if (goal == null) {
            return null;
        }
        String t = goal.trim();
        return StringUtils.hasText(t) ? t : null;
    }
    
    @Transactional
    public Program createProgram(String name, Integer numberOfDays, String goal) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        // Find or create client record for this user
        Client client = clientRepository.findByUserId(userId)
                .orElseGet(() -> {
                    // Create client record if it doesn't exist
                    Client newClient = new Client();
                    newClient.setUserId(userId);
                    newClient.setCreatedAt(LocalDateTime.now());
                    return clientRepository.save(newClient);
                });
        
        // Create the program
        Program program = new Program();
        program.setName(name);
        program.setClientId(client.getId());
        program.setNumberOfSessions(numberOfDays);
        program.setGoal(normalizeGoal(goal));
        program.setCreatedAt(LocalDateTime.now());
        
        // Save program first to get the ID
        program = programRepository.save(program);
        
        // Create sessions (days) for the program
        List<Session> sessions = new ArrayList<>();
        for (int i = 1; i <= numberOfDays; i++) {
            Session session = new Session();
            session.setProgramId(program.getId());
            session.setName("Day " + i);
            session.setOrderNumber(i);
            session.setCreatedAt(LocalDateTime.now());
            sessions.add(session);
        }
        
        // Save all sessions
        sessionRepository.saveAll(sessions);
        
        if (client.getActiveProgramId() == null) {
            client.setActiveProgramId(program.getId());
            clientRepository.save(client);
        }
        
        return program;
    }
    
    @Transactional(readOnly = true)
    public List<ProgramListDTO> getProgramsForCurrentUser() {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        List<Program> programs = programRepository.findByUserId(userId);
        final Integer activeId = clientRepository.findByUserId(userId)
            .map(Client::getActiveProgramId)
            .orElse(null);
        List<ProgramListDTO> out = new ArrayList<>();
        for (int i = 0; i < programs.size(); i++) {
            Program p = programs.get(i);
            boolean isActive = activeId != null
                ? activeId.equals(p.getId())
                : (i == 0);
            out.add(mapToProgramListDTO(p, isActive));
        }
        return out;
    }
    
    private ProgramListDTO mapToProgramListDTO(Program program, boolean active) {
        ProgramListDTO dto = new ProgramListDTO();
        dto.setId(program.getId());
        dto.setName(program.getName());
        dto.setNumberOfSessions(program.getNumberOfSessions());
        dto.setGoal(program.getGoal());
        dto.setActive(active);
        return dto;
    }
    
    @Transactional
    public void updateProgram(Integer programId, String goal) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        if (!isProgramOwnedByUser(programId, userId)) {
            throw new RuntimeException("Program with id " + programId + " does not belong to the current user");
        }
        Program program = programRepository.findById(programId)
            .orElseThrow(() -> new RuntimeException("Program not found"));
        program.setGoal(normalizeGoal(goal));
        programRepository.save(program);
    }
    
    @Transactional
    public void setActiveProgram(Integer programId) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        if (!isProgramOwnedByUser(programId, userId)) {
            throw new RuntimeException("Program with id " + programId + " does not belong to the current user");
        }
        Client client = clientRepository.findByUserId(userId)
            .orElseThrow(() -> new RuntimeException("Client record not found for user"));
        client.setActiveProgramId(programId);
        clientRepository.save(client);
    }
    
    /**
     * Check if a program belongs to the current authenticated user
     */
    @Transactional(readOnly = true)
    public boolean isProgramOwnedByUser(Integer programId, Integer userId) {
        Optional<Program> programOpt = programRepository.findById(programId);
        if (programOpt.isEmpty()) {
            return false;
        }
        
        Program program = programOpt.get();
        Optional<Client> clientOpt = clientRepository.findById(program.getClientId());
        if (clientOpt.isEmpty()) {
            return false;
        }
        
        return clientOpt.get().getUserId().equals(userId);
    }
    
    @Transactional
    public void deleteProgram(Integer programId) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        // Check ownership
        if (!isProgramOwnedByUser(programId, userId)) {
            throw new RuntimeException("Program with id " + programId + " does not belong to the current user");
        }
        
        // Cascade delete will handle sessions and exercise instances automatically
        programRepository.deleteById(programId);
    }
}

