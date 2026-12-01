package com.utrain.trainer_app.repository;

import main.java.com.utrain.trainer_app.entity.Client;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface ClientRepository extends JpaRepository<Client, Integer> {
    boolean existsById(Integer id);
    Optional<Client> findByUserId(Integer userId);
}

