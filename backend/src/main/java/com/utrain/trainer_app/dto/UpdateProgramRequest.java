package com.utrain.trainer_app.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Update optional program fields (e.g. goal)")
public class UpdateProgramRequest {

    @Size(max = 2000, message = "Goal must be at most 2000 characters")
    @Schema(description = "What you want to achieve with this program; omit or use empty to clear", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
    private String goal;
}
