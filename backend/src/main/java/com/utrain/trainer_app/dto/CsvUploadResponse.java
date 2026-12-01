package com.utrain.trainer_app.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Result of a bulk exercise CSV upload")
public class CsvUploadResponse {

    @Schema(description = "Number of exercises successfully created", example = "12")
    private int createdCount;

    @Schema(description = "Number of rows that were skipped due to errors", example = "1")
    private int errorCount;

    @Schema(description = "Names of exercises that were created", example = "[\"Bench Press\", \"Squat\"]")
    private List<String> createdExercises = new ArrayList<>();

    @Schema(description = "Per-row error messages for rows that could not be imported",
            example = "[\"Row 4: Invalid primary muscle group: 'Bicep'\"]")
    private List<String> errors = new ArrayList<>();
}
