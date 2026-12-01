package main.java.com.utrain.trainer_app.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "exercise_instances")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExerciseInstance {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    
    @Column(name = "session_id", nullable = false)
    private Integer sessionId;
    
    @Column(name = "exercise_id", nullable = false)
    private Integer exerciseId;
    
    @Column(name = "order_number", nullable = false)
    private Integer orderNumber;
    
    @Column(name = "sets")
    private Integer sets;
    
    @Column(name = "reps")
    private Integer reps;
    
    @Column(name = "load", precision = 6, scale = 2)
    private BigDecimal load; // kg or lbs
    
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    
    // Relationships
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", insertable = false, updatable = false)
    private Session session;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id", insertable = false, updatable = false)
    private Exercise exercise;
}
