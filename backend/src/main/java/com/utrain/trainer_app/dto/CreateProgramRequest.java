package com.utrain.trainer_app.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to create a new program", 
        example = "{\"name\":\"12 Week Strength Program\",\"numberOfDays\":12,\"goal\":\"Build leg strength for hiking\"}")
public class CreateProgramRequest {
    
    @NotBlank(message = "Program name is required")
    @Schema(description = "Name of the program", example = "12 Week Strength Program", requiredMode = Schema.RequiredMode.REQUIRED)
    private String name;
    
    @NotNull(message = "Number of days is required")
    @Min(value = 1, message = "Number of days must be at least 1")
    @Schema(description = "Number of days/sessions in the program", example = "12", requiredMode = Schema.RequiredMode.REQUIRED)
    private Integer numberOfDays;
    
    @Size(max = 2000, message = "Goal must be at most 2000 characters")
    @Schema(description = "What you want to achieve with this program (optional)", example = "Build leg strength for hiking", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
    private String goal;
}

