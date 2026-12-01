package com.utrain.trainer_app.service;

import main.java.com.utrain.trainer_app.entity.User;
import main.java.com.utrain.trainer_app.entity.UserRole;
import com.utrain.trainer_app.repository.UserRepository;
import com.utrain.trainer_app.util.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class UserService {
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private JwtUtil jwtUtil;
    
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    
    @Transactional
    public User createUser(String name, String email, UserRole role, String password) {
        // Check if email already exists
        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("User with email " + email + " already exists");
        }
        
        // Validate password is provided
        if (password == null || password.trim().isEmpty()) {
            throw new RuntimeException("Password is required");
        }
        
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setRole(role.name().toLowerCase());
        user.setIsTrainer(role == UserRole.TRAINER);
        user.setCreatedAt(LocalDateTime.now());
        
        // Hash and store password
        user.setPasswordHash(passwordEncoder.encode(password));
        
        return userRepository.save(user);
    }
    
    @Transactional(readOnly = true)
    public User authenticateUser(String email, String password) {
        Optional<User> userOpt = userRepository.findByEmail(email);
        
        if (userOpt.isEmpty()) {
            throw new RuntimeException("Invalid email or password");
        }
        
        User user = userOpt.get();
        
        // Check if password matches
        if (user.getPasswordHash() == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new RuntimeException("Invalid email or password");
        }
        
        return user;
    }
    
    @Transactional(readOnly = true)
    public Optional<User> findById(Integer userId) {
        return userRepository.findById(userId);
    }
    
    @Transactional(readOnly = true)
    public Optional<User> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }
}

