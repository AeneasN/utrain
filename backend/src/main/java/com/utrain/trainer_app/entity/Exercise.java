package main.java.com.utrain.trainer_app.entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "exercises")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Exercise {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    
    @Column(name = "name", nullable = false, length = 100)
    private String name;
    
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;
    
    @Column(name = "primary_muscle_groups", columnDefinition = "INTEGER[]")
    private Integer[] primaryMuscleGroups;
    
    @Column(name = "secondary_muscle_groups", columnDefinition = "INTEGER[]")
    private Integer[] secondaryMuscleGroups;
    
    /** Difficulty level ID. See {@link com.utrain.trainer_app.enums.Difficulty}. */
    @Column(name = "difficulty")
    private Integer difficulty;
    
    /** Equipment ID. See {@link com.utrain.trainer_app.enums.Equipment}. */
    @Column(name = "equipment")
    private Integer equipment;
    
    /** Movement pattern ID. See {@link com.utrain.trainer_app.enums.MovementPattern}. */
    @Column(name = "movement_pattern")
    private Integer movementPattern;
    
    @Column(name = "created_at")
    private LocalDateTime createdAt;
    
    // Relationships (excluded from JSON: lazy collections after TX would cause LazyInitializationException)
    @OneToMany(mappedBy = "exercise", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonIgnore
    private List<ExerciseInstance> exerciseInstances;
    
    @OneToMany(mappedBy = "exercise", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonIgnore
    private List<WorkoutEntry> workoutEntries;
}
