package com.utrain.trainer_app.util;

import main.java.com.utrain.trainer_app.entity.User;
import com.utrain.trainer_app.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class SecurityUtil {
    
    @Autowired
    private UserRepository userRepository;
    
    /**
     * Get the current authenticated user's ID from the security context
     * @return User ID, or null if not authenticated
     */
    public Integer getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof Integer) {
            return (Integer) authentication.getPrincipal();
        }
        return null;
    }
    
    /**
     * Get the current authenticated user
     * @return User, or null if not authenticated
     */
    public User getCurrentUser() {
        Integer userId = getCurrentUserId();
        if (userId == null) {
            return null;
        }
        return userRepository.findById(userId).orElse(null);
    }
    
    /**
     * Check if the current user is a trainer
     * @return true if user is a trainer, false otherwise
     * @throws RuntimeException if not authenticated
     */
    public boolean isTrainer() {
        User user = getCurrentUser();
        if (user == null) {
            throw new RuntimeException("User must be authenticated");
        }
        return user.getIsTrainer() != null && user.getIsTrainer();
    }
    
    /**
     * Require that the current user is a trainer
     * @throws RuntimeException if not authenticated or not a trainer
     */
    public void requireTrainer() {
        if (!isTrainer()) {
            throw new RuntimeException("This operation requires trainer role");
        }
    }
    
    /**
     * Check if a user is currently authenticated
     * @return true if authenticated, false otherwise
     */
    public boolean isAuthenticated() {
        return getCurrentUserId() != null;
    }
    
    /**
     * Require authentication - throws exception if not authenticated
     * @return User ID
     * @throws RuntimeException if not authenticated
     */
    public Integer requireAuthenticatedUserId() {
        Integer userId = getCurrentUserId();
        if (userId == null) {
            throw new RuntimeException("User must be authenticated");
        }
        return userId;
    }
}

