package com.utrain.trainer_app.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Program information for list display")
public class ProgramListDTO {
    
    @Schema(description = "Program ID", example = "1")
    private Integer id;
    
    @Schema(description = "Program name", example = "12 Week Strength Program")
    private String name;
    
    @Schema(description = "Number of sessions in the program", example = "12")
    private Integer numberOfSessions;
    
    @Schema(description = "What the user wants to achieve (optional free text)", example = "Build leg strength for hiking")
    private String goal;
    
    @Schema(description = "Whether this is the client’s active program (drives Today’s plan)")
    private Boolean active;
}

