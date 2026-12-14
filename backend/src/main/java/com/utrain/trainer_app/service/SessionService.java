package com.utrain.trainer_app.service;

import com.utrain.trainer_app.dto.SessionDTO;
import com.utrain.trainer_app.dto.TodaysPlanResponse;
import main.java.com.utrain.trainer_app.entity.ExerciseInstance;
import main.java.com.utrain.trainer_app.entity.Program;
import main.java.com.utrain.trainer_app.entity.Session;
import main.java.com.utrain.trainer_app.entity.WorkoutSession;
import com.utrain.trainer_app.repository.ExerciseInstanceRepository;
import com.utrain.trainer_app.repository.ExerciseRepository;
import com.utrain.trainer_app.repository.ClientRepository;
import com.utrain.trainer_app.repository.ProgramRepository;
import com.utrain.trainer_app.repository.SessionRepository;
import com.utrain.trainer_app.repository.WorkoutSessionRepository;
import main.java.com.utrain.trainer_app.entity.Client;
import com.utrain.trainer_app.util.SecurityUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class SessionService {
    
    @Autowired
    private SessionRepository sessionRepository;
    
    @Autowired
    private ProgramRepository programRepository;
    
    @Autowired
    private ClientRepository clientRepository;
    
    @Autowired
    private org.springframework.context.ApplicationContext applicationContext;
    
    @Autowired
    private SecurityUtil securityUtil;
    
    @Autowired
    private WorkoutSessionRepository workoutSessionRepository;
    
    @Autowired
    private ExerciseInstanceRepository exerciseInstanceRepository;
    
    @Autowired
    private ExerciseRepository exerciseRepository;
    
    // Lazy load to avoid circular dependency
    private ProgramService getProgramService() {
        return applicationContext.getBean(ProgramService.class);
    }
    
    @Transactional(readOnly = true)
    public SessionDTO getSessionById(Integer sessionId) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session not found with id: " + sessionId));
        
        // Check ownership via program
        if (!getProgramService().isProgramOwnedByUser(session.getProgramId(), userId)) {
            throw new RuntimeException("Session does not belong to the current user");
        }
        
        return mapToDTO(session);
    }
    
    private SessionDTO mapToDTO(Session session) {
        SessionDTO dto = new SessionDTO();
        dto.setId(session.getId());
        dto.setProgramId(session.getProgramId());
        dto.setName(session.getName());
        dto.setOrderNumber(session.getOrderNumber());
        dto.setCreatedAt(session.getCreatedAt());
        
        // Map exercise instances to DTOs
        if (session.getExerciseInstances() != null) {
            List<SessionDTO.ExerciseInfoDTO> exercises = session.getExerciseInstances().stream()
                    .sorted((e1, e2) -> Integer.compare(e1.getOrderNumber(), e2.getOrderNumber()))
                    .map(this::mapExerciseInstanceToDTO)
                    .collect(Collectors.toList());
            dto.setExercises(exercises);
        }
        
        return dto;
    }
    
    private SessionDTO.ExerciseInfoDTO mapExerciseInstanceToDTO(ExerciseInstance exerciseInstance) {
        SessionDTO.ExerciseInfoDTO exerciseDTO = new SessionDTO.ExerciseInfoDTO();
        exerciseDTO.setExerciseInstanceId(exerciseInstance.getId());
        exerciseDTO.setExerciseId(exerciseInstance.getExerciseId());
        exerciseDTO.setOrderNumber(exerciseInstance.getOrderNumber());
        exerciseDTO.setSets(exerciseInstance.getSets());
        exerciseDTO.setReps(exerciseInstance.getReps());
        exerciseDTO.setLoad(exerciseInstance.getLoad());
        
        // Include exercise details if loaded
        if (exerciseInstance.getExercise() != null) {
            exerciseDTO.setExerciseName(exerciseInstance.getExercise().getName());
            exerciseDTO.setExerciseDescription(exerciseInstance.getExercise().getDescription());
        }
        
        return exerciseDTO;
    }
    
    @Transactional
    public Session createSession(Integer programId, String name) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        // Check program ownership
        if (!getProgramService().isProgramOwnedByUser(programId, userId)) {
            throw new RuntimeException("Program with id " + programId + " does not belong to the current user");
        }
        
        // Find the next order number for this program
        List<Session> existingSessions = sessionRepository.findByProgramIdOrderByOrderNumber(programId);
        int nextOrderNumber = existingSessions.isEmpty() 
            ? 1 
            : existingSessions.get(existingSessions.size() - 1).getOrderNumber() + 1;
        
        // Create the session
        Session session = new Session();
        session.setProgramId(programId);
        session.setName(name != null && !name.trim().isEmpty() ? name : "Session " + nextOrderNumber);
        session.setOrderNumber(nextOrderNumber);
        session.setCreatedAt(LocalDateTime.now());
        
        return sessionRepository.save(session);
    }
    
    @Transactional
    public Session updateSessionName(Integer sessionId, String name) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session with id " + sessionId + " does not exist"));
        
        // Check ownership via program
        if (!getProgramService().isProgramOwnedByUser(session.getProgramId(), userId)) {
            throw new RuntimeException("Session does not belong to the current user");
        }
        
        session.setName(name);
        return sessionRepository.save(session);
    }
    
    @Transactional
    public void deleteSession(Integer sessionId) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session with id " + sessionId + " does not exist"));
        
        // Check ownership via program
        if (!getProgramService().isProgramOwnedByUser(session.getProgramId(), userId)) {
            throw new RuntimeException("Session does not belong to the current user");
        }
        
        sessionRepository.deleteById(sessionId);
    }
    
    /**
     * Get the next session for today's plan.
     * Returns the session that comes after the most recent workout entry,
     * or the first session if no entries exist.
     * When the user has just completed the final day of a program, wraps to day 1 (first session by order).
     * Returns noProgram() if user has no programs.
     */
    @Transactional(readOnly = true)
    public TodaysPlanResponse getTodaysPlan() {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        List<Program> programs = programRepository.findByUserId(userId);
        if (programs.isEmpty()) {
            return TodaysPlanResponse.noProgram();
        }
        
        Program activeProgram = resolveActiveProgramForUser(userId, programs);
        if (activeProgram == null) {
            return TodaysPlanResponse.noProgram();
        }
        Integer programId = activeProgram.getId();
        
        List<WorkoutSession> workoutSessions = workoutSessionRepository
            .findByUserIdAndProgramIdOrderByDateDesc(userId, programId);
        
        List<Session> programSessions = sessionRepository.findByProgramIdOrderByOrderNumber(programId);
        if (programSessions.isEmpty()) {
            return TodaysPlanResponse.noProgram();
        }
        
        Session nextSession;
        if (workoutSessions.isEmpty()) {
            nextSession = programSessions.get(0);
        } else {
            WorkoutSession mostRecentWorkout = workoutSessions.get(0);
            Integer completedSessionId = mostRecentWorkout.getSessionId();
            Optional<Session> completedSessionOpt = sessionRepository.findById(completedSessionId);
            if (completedSessionOpt.isEmpty()) {
                nextSession = programSessions.get(0);
            } else {
                Session completedSession = completedSessionOpt.get();
                Integer nextOrderNumber = completedSession.getOrderNumber() + 1;
                Optional<Session> nextSessionOpt = programSessions.stream()
                    .filter(s -> s.getOrderNumber().equals(nextOrderNumber))
                    .findFirst();
                if (nextSessionOpt.isPresent()) {
                    nextSession = nextSessionOpt.get();
                } else {
                    nextSession = programSessions.get(0);
                }
            }
        }
        
        return TodaysPlanResponse.withSession(mapToDTO(nextSession));
    }
    
    /**
     * Uses the client's stored active program id when it matches a program they own;
     * otherwise falls back to the first program in the list (newest by creation order in repository).
     */
    private Program resolveActiveProgramForUser(Integer userId, List<Program> programs) {
        Integer activeId = clientRepository.findByUserId(userId)
            .map(Client::getActiveProgramId)
            .orElse(null);
        if (activeId != null) {
            for (Program p : programs) {
                if (p.getId().equals(activeId)) {
                    return p;
                }
            }
        }
        return programs.get(0);
    }
    
    /**
     * Record that the user completed this workout day. Creates a {@link WorkoutSession} row
     * so the next call to {@link #getTodaysPlan()} advances to the following session.
     * Idempotent for the same calendar day.
     */
    @Transactional
    public void completeTodaysWorkoutSession(Integer sessionId) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        Session session = sessionRepository.findById(sessionId)
            .orElseThrow(() -> new RuntimeException("Session with id " + sessionId + " does not exist"));
        if (!getProgramService().isProgramOwnedByUser(session.getProgramId(), userId)) {
            throw new RuntimeException("Session does not belong to the current user");
        }
        Program program = programRepository.findById(session.getProgramId())
            .orElseThrow(() -> new RuntimeException("Program not found"));
        LocalDate today = LocalDate.now();
        if (workoutSessionRepository.existsByClientIdAndProgramIdAndSessionIdAndSessionDate(
            program.getClientId(), program.getId(), sessionId, today)) {
            return;
        }
        WorkoutSession entry = new WorkoutSession();
        entry.setClientId(program.getClientId());
        entry.setProgramId(program.getId());
        entry.setSessionId(sessionId);
        entry.setSessionDate(today);
        entry.setCreatedAt(LocalDateTime.now());
        workoutSessionRepository.save(entry);
    }
    
    @Transactional(readOnly = true)
    public List<Session> getSessionsByProgramId(Integer programId) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        // Check program ownership
        if (!getProgramService().isProgramOwnedByUser(programId, userId)) {
            throw new RuntimeException("Program with id " + programId + " does not belong to the current user");
        }
        
        return sessionRepository.findByProgramIdOrderByOrderNumber(programId);
    }
    
    /**
     * Add an exercise to a session (create an exercise instance)
     */
    @Transactional
    public ExerciseInstance addExerciseToSession(
            Integer sessionId, 
            Integer exerciseId, 
            Integer sets, 
            Integer reps, 
            java.math.BigDecimal load) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        
        // Get session and check ownership
        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Session with id " + sessionId + " does not exist"));
        
        if (!getProgramService().isProgramOwnedByUser(session.getProgramId(), userId)) {
            throw new RuntimeException("Session does not belong to the current user");
        }
        
        // Verify exercise exists
        if (!exerciseRepository.existsById(exerciseId)) {
            throw new RuntimeException("Exercise with id " + exerciseId + " does not exist");
        }
        
        // Get existing exercise instances for this session to determine next order number
        List<ExerciseInstance> existingInstances = exerciseInstanceRepository
            .findBySessionIdOrderByOrderNumber(sessionId);
        int nextOrderNumber = existingInstances.isEmpty() 
            ? 1 
            : existingInstances.get(existingInstances.size() - 1).getOrderNumber() + 1;
        
        // Create exercise instance
        ExerciseInstance instance = new ExerciseInstance();
        instance.setSessionId(sessionId);
        instance.setExerciseId(exerciseId);
        instance.setOrderNumber(nextOrderNumber);
        instance.setSets(sets);
        instance.setReps(reps);
        instance.setLoad(load);
        instance.setCreatedAt(LocalDateTime.now());
        
        return exerciseInstanceRepository.save(instance);
    }
    
    /**
     * Remove an exercise instance from a session (e.g. when editing program days).
     */
    @Transactional
    public void deleteExerciseInstance(Integer sessionId, Integer exerciseInstanceId) {
        Integer userId = securityUtil.requireAuthenticatedUserId();
        Session session = sessionRepository.findById(sessionId)
            .orElseThrow(() -> new RuntimeException("Session with id " + sessionId + " does not exist"));
        if (!getProgramService().isProgramOwnedByUser(session.getProgramId(), userId)) {
            throw new RuntimeException("Session does not belong to the current user");
        }
        ExerciseInstance instance = exerciseInstanceRepository.findById(exerciseInstanceId)
            .orElseThrow(() -> new RuntimeException("Exercise instance not found"));
        if (!instance.getSessionId().equals(sessionId)) {
            throw new RuntimeException("Exercise instance does not belong to this session");
        }
        exerciseInstanceRepository.deleteInstanceById(exerciseInstanceId);
    }
}

