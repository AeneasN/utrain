package com.utrain.trainer_app.repository;

import main.java.com.utrain.trainer_app.entity.Program;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ProgramRepository extends JpaRepository<Program, Integer> {
    
    @Query("SELECT p FROM Program p WHERE p.clientId IN " +
           "(SELECT c.id FROM Client c WHERE c.userId = :userId) " +
           "ORDER BY p.createdAt DESC")
    List<Program> findByUserId(@Param("userId") Integer userId);
}

