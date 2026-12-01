package com.utrain.trainer_app.controller;

import com.utrain.trainer_app.dto.CreateExerciseRequest;
import com.utrain.trainer_app.dto.CsvUploadResponse;
import com.utrain.trainer_app.dto.EnumOptionDTO;
import com.utrain.trainer_app.dto.MuscleGroupDTO;
import main.java.com.utrain.trainer_app.entity.Exercise;
import com.utrain.trainer_app.enums.MuscleGroup;
import com.utrain.trainer_app.service.ExerciseService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/exercises")
@Tag(name = "Exercises", description = "Exercise management and search endpoints")
public class ExerciseController {
    
    @Autowired
    private ExerciseService exerciseService;
    
    @GetMapping
    @Operation(
        summary = "Search exercises", 
        description = "Search exercises by name prefix (case-insensitive, e.g. \"be\" matches \"Bench Press\") and " +
            "optionally filter by muscle group, difficulty, equipment, and movement pattern. " +
            "All parameters are optional; with none provided every exercise is returned. " +
            "Results are sorted by name."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Exercises retrieved successfully",
                    content = @Content(schema = @Schema(implementation = Exercise.class)))
    })
    public ResponseEntity<List<Exercise>> searchExercises(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Integer muscleGroupId,
            @RequestParam(required = false) Integer difficulty,
            @RequestParam(required = false) Integer equipment,
            @RequestParam(required = false) Integer movementPattern) {
        
        List<Exercise> exercises = exerciseService.searchExercises(
                search, muscleGroupId, difficulty, equipment, movementPattern);
        return ResponseEntity.ok(exercises);
    }
    
    @GetMapping("/muscle-group/{muscleGroupId}")
    @Operation(
        summary = "Get exercises by muscle group", 
        description = "Returns all exercises that target the specified muscle group (primary or secondary)"
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Exercises retrieved successfully",
                    content = @Content(schema = @Schema(implementation = Exercise.class))),
        @ApiResponse(responseCode = "400", description = "Invalid muscle group ID")
    })
    public ResponseEntity<List<Exercise>> getExercisesByMuscleGroup(@PathVariable Integer muscleGroupId) {
        try {
            MuscleGroup muscleGroup = MuscleGroup.getById(muscleGroupId);
            List<Exercise> exercises = exerciseService.getExercisesByMuscleGroup(muscleGroup);
            return ResponseEntity.ok(exercises);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @PostMapping
    @Operation(
        summary = "Create a new exercise", 
        description = "Creates a new exercise in the global exercises catalog. Requires at least one primary muscle group."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
        description = "Exercise creation request",
        required = true,
        content = @Content(
            schema = @Schema(implementation = CreateExerciseRequest.class),
            examples = @ExampleObject(
                name = "Example Request",
                value = "{\"name\":\"Bench Press\",\"description\":\"Chest exercise using barbell\",\"primaryMuscleGroupIds\":[1,4],\"secondaryMuscleGroupIds\":[8],\"difficultyId\":2,\"equipmentId\":1,\"movementPatternId\":1}"
            )
        )
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "Exercise created successfully",
                    content = @Content(schema = @Schema(implementation = Exercise.class))),
        @ApiResponse(responseCode = "400", description = "Invalid input or invalid muscle group IDs"),
        @ApiResponse(responseCode = "403", description = "Forbidden - only trainers can create exercises")
    })
    public ResponseEntity<Exercise> createExercise(@Valid @RequestBody CreateExerciseRequest request) {
        try {
            Exercise exercise = exerciseService.createExercise(
                request.getName(),
                request.getDescription(),
                request.getPrimaryMuscleGroupIds(),
                request.getSecondaryMuscleGroupIds(),
                request.getDifficultyId(),
                request.getEquipmentId(),
                request.getMovementPatternId()
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(exercise);
        } catch (RuntimeException e) {
            if (e.getMessage().contains("trainer")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
    
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(
        summary = "Bulk upload exercises from a CSV file",
        description = "Uploads a CSV file to create multiple exercises at once. " +
            "The CSV must include a header row with the columns: name, description, " +
            "primary_muscle_groups, secondary_muscle_groups. Muscle group cells may " +
            "list one or more groups by name (e.g. \"Chest\") or numeric ID (e.g. 1), " +
            "separated by '|' or ';'. Rows that fail validation are skipped and " +
            "reported individually while valid rows are still imported. Requires the trainer role."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "CSV processed (see response body for per-row results)",
                    content = @Content(schema = @Schema(implementation = CsvUploadResponse.class))),
        @ApiResponse(responseCode = "400", description = "Invalid or empty CSV file / missing required columns"),
        @ApiResponse(responseCode = "403", description = "Forbidden - only trainers can upload exercises")
    })
    public ResponseEntity<CsvUploadResponse> uploadExercisesCsv(
            @RequestParam("file") MultipartFile file) {
        try {
            CsvUploadResponse result = exerciseService.importExercisesFromCsv(file);
            return ResponseEntity.ok(result);
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().toLowerCase().contains("trainer")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
    
    @DeleteMapping("/{id}")
    @Operation(
        summary = "Delete an exercise", 
        description = "Deletes an exercise from the global catalog. This will also delete all associated exercise instances. This action cannot be undone."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "204", description = "Exercise deleted successfully"),
        @ApiResponse(responseCode = "404", description = "Exercise not found")
    })
    public ResponseEntity<Void> deleteExercise(@PathVariable Integer id) {
        try {
            exerciseService.deleteExercise(id);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }
    
    @GetMapping("/muscle-groups")
    @Operation(
        summary = "Get all muscle groups", 
        description = "Returns the complete list of available muscle groups with their IDs and names. Use this to populate UI dropdowns and validate muscle group selections."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Muscle groups retrieved successfully",
                    content = @Content(schema = @Schema(implementation = MuscleGroupDTO.class)))
    })
    public ResponseEntity<List<MuscleGroupDTO>> getAllMuscleGroups() {
        List<MuscleGroupDTO> muscleGroups = exerciseService.getAllMuscleGroups();
        return ResponseEntity.ok(muscleGroups);
    }
    
    @GetMapping("/difficulties")
    @Operation(
        summary = "Get all difficulty levels",
        description = "Returns the list of available difficulty levels with their IDs and names. Use this to populate UI dropdowns and validate difficulty selections."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Difficulty levels retrieved successfully",
                    content = @Content(schema = @Schema(implementation = EnumOptionDTO.class)))
    })
    public ResponseEntity<List<EnumOptionDTO>> getAllDifficulties() {
        return ResponseEntity.ok(exerciseService.getAllDifficulties());
    }
    
    @GetMapping("/equipment")
    @Operation(
        summary = "Get all equipment types",
        description = "Returns the list of available equipment types with their IDs and names. Use this to populate UI dropdowns and validate equipment selections."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Equipment types retrieved successfully",
                    content = @Content(schema = @Schema(implementation = EnumOptionDTO.class)))
    })
    public ResponseEntity<List<EnumOptionDTO>> getAllEquipment() {
        return ResponseEntity.ok(exerciseService.getAllEquipment());
    }
    
    @GetMapping("/movement-patterns")
    @Operation(
        summary = "Get all movement patterns",
        description = "Returns the list of available movement patterns with their IDs and names. Use this to populate UI dropdowns and validate movement pattern selections."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Movement patterns retrieved successfully",
                    content = @Content(schema = @Schema(implementation = EnumOptionDTO.class)))
    })
    public ResponseEntity<List<EnumOptionDTO>> getAllMovementPatterns() {
        return ResponseEntity.ok(exerciseService.getAllMovementPatterns());
    }
}

