package com.utrain.trainer_app.repository;

import main.java.com.utrain.trainer_app.entity.ExerciseInstance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ExerciseInstanceRepository extends JpaRepository<ExerciseInstance, Integer> {
    List<ExerciseInstance> findBySessionIdOrderByOrderNumber(Integer sessionId);

    /**
     * Deletes with a direct JPQL statement. deleteById() goes through the persistence
     * context, where the owning Session's cascade can silently undo the removal.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM ExerciseInstance e WHERE e.id = :id")
    int deleteInstanceById(@Param("id") Integer id);
}

