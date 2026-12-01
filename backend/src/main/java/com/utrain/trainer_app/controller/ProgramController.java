package com.utrain.trainer_app.controller;

import com.utrain.trainer_app.dto.CreateProgramRequest;
import com.utrain.trainer_app.dto.ProgramListDTO;
import com.utrain.trainer_app.dto.UpdateProgramRequest;
import main.java.com.utrain.trainer_app.entity.Program;
import com.utrain.trainer_app.service.ProgramService;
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
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/programs")
@Tag(name = "Programs", description = "Program management endpoints")
public class ProgramController {
    
    @Autowired
    private ProgramService programService;
    
    @PostMapping
    @Operation(
        summary = "Create a new program", 
        description = "Creates a new program for the authenticated user with the specified name and number of days. Automatically creates sessions (days) for the program."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
        description = "Program creation request",
        required = true,
        content = @Content(
            schema = @Schema(implementation = CreateProgramRequest.class),
            examples = @ExampleObject(
                name = "Example Request",
                value = "{\"name\":\"12 Week Strength Program\",\"numberOfDays\":12}"
            )
        )
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "Program created successfully",
                    content = @Content(schema = @Schema(implementation = Program.class))),
        @ApiResponse(responseCode = "400", description = "Invalid input"),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in")
    })
    public ResponseEntity<Program> createProgram(@Valid @RequestBody CreateProgramRequest request) {
        try {
            Program program = programService.createProgram(
                request.getName(),
                request.getNumberOfDays(),
                request.getGoal()
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(program);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
    
    @GetMapping
    @Operation(
        summary = "Get all programs for the authenticated user", 
        description = "Returns a list of all programs belonging to the currently authenticated user. Each program includes name and number of sessions."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Programs retrieved successfully",
                    content = @Content(schema = @Schema(implementation = ProgramListDTO.class))),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in")
    })
    public ResponseEntity<List<ProgramListDTO>> getProgramsForCurrentUser() {
        try {
            List<ProgramListDTO> programs = programService.getProgramsForCurrentUser();
            return ResponseEntity.ok(programs);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }
    
    @PutMapping("/{id}")
    @Operation(
        summary = "Update program fields",
        description = "Updates optional fields such as goal. Only the program owner may update."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "204", description = "Program updated"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Program does not belong to user")
    })
    public ResponseEntity<Void> updateProgram(
            @PathVariable Integer id,
            @Valid @RequestBody UpdateProgramRequest request) {
        try {
            programService.updateProgram(id, request.getGoal());
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            if (e.getMessage() != null && e.getMessage().contains("not found")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
    
    @PutMapping("/{id}/active")
    @Operation(
        summary = "Set as active program",
        description = "Marks this program as the active one for the user. Drives which program today's plan and workout rotation use. Only one program may be active; this replaces any previous active program."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "204", description = "Active program updated"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Program does not belong to user")
    })
    public ResponseEntity<Void> setActiveProgram(@PathVariable Integer id) {
        try {
            programService.setActiveProgram(id);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            if (e.getMessage() != null && e.getMessage().contains("not found")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
    
    @DeleteMapping("/{id}")
    @Operation(
        summary = "Delete a program", 
        description = "Deletes a program belonging to the authenticated user and all associated sessions and exercise instances. This action cannot be undone."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "204", description = "Program deleted successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in"),
        @ApiResponse(responseCode = "403", description = "Forbidden - program does not belong to user"),
        @ApiResponse(responseCode = "404", description = "Program not found")
    })
    public ResponseEntity<Void> deleteProgram(@PathVariable Integer id) {
        try {
            programService.deleteProgram(id);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            if (e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }
}

