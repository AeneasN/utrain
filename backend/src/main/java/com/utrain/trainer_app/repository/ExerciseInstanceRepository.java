package com.utrain.trainer_app.repository;

import main.java.com.utrain.trainer_app.entity.ExerciseInstance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ExerciseInstanceRepository extends JpaRepository<ExerciseInstance, Integer> {
    List<ExerciseInstance> findBySessionIdOrderByOrderNumber(Integer sessionId);
}

