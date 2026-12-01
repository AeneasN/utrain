package com.utrain.trainer_app.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Generic id/name option for an enum-backed field (difficulty, equipment, movement pattern)")
public class EnumOptionDTO {

    @Schema(description = "Option ID", example = "1")
    private Integer id;

    @Schema(description = "Option display name", example = "Barbell")
    private String name;
}
