package com.utrain.trainer_app.repository;

import main.java.com.utrain.trainer_app.entity.Session;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface SessionRepository extends JpaRepository<Session, Integer> {
    @EntityGraph(attributePaths = {"exerciseInstances", "exerciseInstances.exercise"})
    Optional<Session> findById(Integer id);
    
    List<Session> findByProgramIdOrderByOrderNumber(Integer programId);
}
