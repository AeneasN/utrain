package com.utrain.trainer_app.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Muscle group information")
public class MuscleGroupDTO {
    
    @Schema(description = "Muscle group ID", example = "1")
    private Integer id;
    
    @Schema(description = "Muscle group name", example = "Chest")
    private String name;
}

