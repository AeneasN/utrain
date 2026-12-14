package main.java.com.utrain.trainer_app.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    
    @Column(name = "name", nullable = false, length = 100)
    private String name;
    
    @Column(name = "email", nullable = false, unique = true, length = 100)
    private String email;
    
    @Column(name = "role", nullable = false, length = 20)
    private String role; // 'trainer' or 'client'
    
    @Column(name = "is_trainer", nullable = false)
    private Boolean isTrainer;
    
    @Column(name = "password_hash", length = 255)
    @JsonIgnore // Never return password in JSON responses
    private String passwordHash;
    
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    
    // Relationships. Hidden from JSON: Client points back at User, so serializing
    // these loops forever and breaks the auth response once a client row exists.
    @JsonIgnore
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Client> clientsAsUser;
    
    @JsonIgnore
    @OneToMany(mappedBy = "trainer", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Client> clientsAsTrainer;
    
    // Helper method to keep role and isTrainer in sync
    public void setIsTrainer(Boolean isTrainer) {
        this.isTrainer = isTrainer;
        // Keep role in sync when setting isTrainer
        if (isTrainer != null) {
            this.role = isTrainer ? "trainer" : "client";
        }
    }
}
