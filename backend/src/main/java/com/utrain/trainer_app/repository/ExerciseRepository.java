package com.utrain.trainer_app.repository;

import main.java.com.utrain.trainer_app.entity.Exercise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ExerciseRepository extends JpaRepository<Exercise, Integer> {
    
    /**
     * Search exercises by name (case-insensitive partial match)
     */
    List<Exercise> findByNameContainingIgnoreCase(String name);
    
    /**
     * Find exercises by primary muscle group
     */
    @Query(value = "SELECT * FROM exercises WHERE :muscleGroupId = ANY(primary_muscle_groups)", nativeQuery = true)
    List<Exercise> findByPrimaryMuscleGroup(@Param("muscleGroupId") Integer muscleGroupId);
    
    /**
     * Find exercises by secondary muscle group
     */
    @Query(value = "SELECT * FROM exercises WHERE :muscleGroupId = ANY(secondary_muscle_groups)", nativeQuery = true)
    List<Exercise> findBySecondaryMuscleGroup(@Param("muscleGroupId") Integer muscleGroupId);
    
    /**
     * Find exercises by either primary or secondary muscle group
     */
    @Query(value = "SELECT * FROM exercises WHERE :muscleGroupId = ANY(primary_muscle_groups) OR :muscleGroupId = ANY(secondary_muscle_groups)", nativeQuery = true)
    List<Exercise> findByMuscleGroup(@Param("muscleGroupId") Integer muscleGroupId);
    
    /**
     * Search exercises by name and optionally filter by muscle group
     */
    @Query(value = "SELECT * FROM exercises " +
           "WHERE LOWER(name) LIKE LOWER(CONCAT('%', :searchTerm, '%')) " +
           "AND (:muscleGroupId IS NULL OR :muscleGroupId = ANY(primary_muscle_groups) OR :muscleGroupId = ANY(secondary_muscle_groups)) " +
           "ORDER BY name ASC", nativeQuery = true)
    List<Exercise> searchExercises(@Param("searchTerm") String searchTerm, @Param("muscleGroupId") Integer muscleGroupId);
    
    /**
     * Advanced exercise search used by the program builder.
     *
     * The name term is matched as a case-insensitive PREFIX (e.g. "be" -> "Bench Press").
     * Every filter is optional: pass null to ignore it. Parameters are explicitly
     * cast so PostgreSQL can infer their types even when null is bound.
     */
    @Query(value = "SELECT * FROM exercises WHERE " +
           "(CAST(:searchTerm AS text) IS NULL OR LOWER(name) LIKE LOWER(CONCAT(CAST(:searchTerm AS text), '%'))) AND " +
           "(CAST(:muscleGroupId AS integer) IS NULL OR CAST(:muscleGroupId AS integer) = ANY(primary_muscle_groups) OR CAST(:muscleGroupId AS integer) = ANY(secondary_muscle_groups)) AND " +
           "(CAST(:difficulty AS integer) IS NULL OR difficulty = CAST(:difficulty AS integer)) AND " +
           "(CAST(:equipment AS integer) IS NULL OR equipment = CAST(:equipment AS integer)) AND " +
           "(CAST(:movementPattern AS integer) IS NULL OR movement_pattern = CAST(:movementPattern AS integer)) " +
           "ORDER BY name ASC", nativeQuery = true)
    List<Exercise> searchExercisesAdvanced(
            @Param("searchTerm") String searchTerm,
            @Param("muscleGroupId") Integer muscleGroupId,
            @Param("difficulty") Integer difficulty,
            @Param("equipment") Integer equipment,
            @Param("movementPattern") Integer movementPattern);
}

