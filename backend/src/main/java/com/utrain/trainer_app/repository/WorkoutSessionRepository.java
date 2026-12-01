package com.utrain.trainer_app.repository;

import main.java.com.utrain.trainer_app.entity.WorkoutSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface WorkoutSessionRepository extends JpaRepository<WorkoutSession, Integer> {
    
    @Query("SELECT ws FROM WorkoutSession ws WHERE ws.clientId IN " +
           "(SELECT c.id FROM Client c WHERE c.userId = :userId) " +
           "ORDER BY ws.sessionDate DESC, ws.id DESC")
    List<WorkoutSession> findByUserIdOrderByDateDesc(@Param("userId") Integer userId);
    
    @Query("SELECT ws FROM WorkoutSession ws WHERE ws.clientId IN " +
           "(SELECT c.id FROM Client c WHERE c.userId = :userId) " +
           "AND ws.programId = :programId " +
           "ORDER BY ws.sessionDate DESC, ws.id DESC")
    List<WorkoutSession> findByUserIdAndProgramIdOrderByDateDesc(
        @Param("userId") Integer userId, 
        @Param("programId") Integer programId
    );
    
    Optional<WorkoutSession> findFirstByClientIdInOrderBySessionDateDescIdDesc(
        List<Integer> clientIds
    );
    
    boolean existsByClientIdAndProgramIdAndSessionIdAndSessionDate(
        Integer clientId,
        Integer programId,
        Integer sessionId,
        LocalDate sessionDate
    );
}

