package com.utrain.trainer_app.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to create a new exercise", 
        example = "{\"name\":\"Bench Press\",\"description\":\"Chest exercise using barbell\",\"primaryMuscleGroupIds\":[1,4],\"secondaryMuscleGroupIds\":[8],\"difficultyId\":2,\"equipmentId\":1,\"movementPatternId\":1}")
public class CreateExerciseRequest {
    
    @NotBlank(message = "Exercise name is required")
    @Size(max = 100, message = "Exercise name must be 100 characters or less")
    @Schema(description = "Name of the exercise", example = "Bench Press", requiredMode = Schema.RequiredMode.REQUIRED)
    private String name;
    
    @Schema(description = "Description of the exercise", example = "Chest exercise using barbell")
    private String description;
    
    @NotNull(message = "Primary muscle groups are required")
    @Schema(description = "Array of primary muscle group IDs", example = "[1, 4]", requiredMode = Schema.RequiredMode.REQUIRED)
    private List<Integer> primaryMuscleGroupIds;
    
    @Schema(description = "Array of secondary muscle group IDs (optional)", example = "[8]")
    private List<Integer> secondaryMuscleGroupIds;
    
    @Schema(description = "Difficulty level ID (1=Beginner, 2=Intermediate, 3=Advanced) (optional)", example = "2")
    private Integer difficultyId;
    
    @Schema(description = "Equipment ID (optional). See GET /api/exercises/equipment for the list.", example = "1")
    private Integer equipmentId;
    
    @Schema(description = "Movement pattern ID (optional). See GET /api/exercises/movement-patterns for the list.", example = "1")
    private Integer movementPatternId;
}

