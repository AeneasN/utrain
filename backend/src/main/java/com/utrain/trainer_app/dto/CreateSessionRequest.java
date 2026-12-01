package com.utrain.trainer_app.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to create a new session", 
        example = "{\"name\":\"Day 1 - Upper Body\"}")
public class CreateSessionRequest {
    
    @Size(max = 50, message = "Session name must be 50 characters or less")
    @Schema(description = "Name of the session (optional)", example = "Day 1 - Upper Body")
    private String name;
}

