package com.utrain.trainer_app.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to add an exercise to a session")
public class AddExerciseToSessionRequest {
    
    @NotNull(message = "Exercise ID is required")
    @Schema(description = "ID of the exercise to add", example = "1", requiredMode = Schema.RequiredMode.REQUIRED)
    private Integer exerciseId;
    
    @Schema(description = "Number of sets", example = "3")
    private Integer sets;
    
    @Schema(description = "Number of reps", example = "10")
    private Integer reps;
    
    @Schema(description = "Load in kg or lbs", example = "100.5")
    private java.math.BigDecimal load;
}

