package com.utrain.trainer_app.controller;

import com.utrain.trainer_app.dto.AddExerciseToSessionRequest;
import com.utrain.trainer_app.dto.CreateSessionRequest;
import com.utrain.trainer_app.dto.SessionDTO;
import com.utrain.trainer_app.dto.TodaysPlanResponse;
import com.utrain.trainer_app.dto.UpdateSessionRequest;
import main.java.com.utrain.trainer_app.entity.ExerciseInstance;
import main.java.com.utrain.trainer_app.entity.Session;
import com.utrain.trainer_app.service.SessionService;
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
@Tag(name = "Sessions", description = "Session management endpoints")
public class SessionController {
    
    @Autowired
    private SessionService sessionService;
    
    @GetMapping("/api/sessions/{id}")
    @Operation(summary = "Get a session by ID", description = "Retrieves a session with its exercise instances")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Session found",
                    content = @Content(schema = @Schema(implementation = SessionDTO.class))),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in"),
        @ApiResponse(responseCode = "403", description = "Forbidden - session does not belong to user"),
        @ApiResponse(responseCode = "404", description = "Session not found")
    })
    public ResponseEntity<SessionDTO> getSession(@PathVariable Integer id) {
        try {
            SessionDTO sessionDTO = sessionService.getSessionById(id);
            return ResponseEntity.ok(sessionDTO);
        } catch (RuntimeException e) {
            if (e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }
    
    @PostMapping("/api/programs/{programId}/sessions")
    @Operation(
        summary = "Create a new session for a program", 
        description = "Creates a new session and automatically assigns it to the specified program. The order number is automatically calculated."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
        description = "Session creation request",
        required = true,
        content = @Content(
            schema = @Schema(implementation = CreateSessionRequest.class),
            examples = @ExampleObject(
                name = "Example Request",
                value = "{\"name\":\"Day 1 - Upper Body\"}"
            )
        )
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "Session created successfully",
                    content = @Content(schema = @Schema(implementation = Session.class))),
        @ApiResponse(responseCode = "400", description = "Invalid input"),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in"),
        @ApiResponse(responseCode = "403", description = "Forbidden - program does not belong to user")
    })
    public ResponseEntity<Session> createSession(
            @PathVariable Integer programId,
            @Valid @RequestBody CreateSessionRequest request) {
        try {
            Session session = sessionService.createSession(programId, request.getName());
            return ResponseEntity.status(HttpStatus.CREATED).body(session);
        } catch (RuntimeException e) {
            if (e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
    
    @PutMapping("/api/sessions/{id}")
    @Operation(
        summary = "Update a session name", 
        description = "Updates the name of an existing session. Useful for renaming auto-generated session names."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
        description = "Session update request",
        required = true,
        content = @Content(
            schema = @Schema(implementation = UpdateSessionRequest.class),
            examples = @ExampleObject(
                name = "Example Request",
                value = "{\"name\":\"Day 1 - Upper Body Strength\"}"
            )
        )
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Session updated successfully",
                    content = @Content(schema = @Schema(implementation = Session.class))),
        @ApiResponse(responseCode = "400", description = "Invalid input"),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in"),
        @ApiResponse(responseCode = "403", description = "Forbidden - session does not belong to user"),
        @ApiResponse(responseCode = "404", description = "Session not found")
    })
    public ResponseEntity<Session> updateSessionName(
            @PathVariable Integer id,
            @Valid @RequestBody UpdateSessionRequest request) {
        try {
            Session session = sessionService.updateSessionName(id, request.getName());
            return ResponseEntity.ok(session);
        } catch (RuntimeException e) {
            if (e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }
    
    @DeleteMapping("/api/sessions/{id}")
    @Operation(
        summary = "Delete a session", 
        description = "Deletes a session and all associated exercise instances. This action cannot be undone."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "204", description = "Session deleted successfully"),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in"),
        @ApiResponse(responseCode = "403", description = "Forbidden - session does not belong to user"),
        @ApiResponse(responseCode = "404", description = "Session not found")
    })
    public ResponseEntity<Void> deleteSession(@PathVariable Integer id) {
        try {
            sessionService.deleteSession(id);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            if (e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }
    
    @GetMapping("/api/sessions/todays-plan")
    @Operation(
        summary = "Get today's plan session", 
        description = "Returns the next session for the user's program. This is the session that comes after the most recent workout entry, or the first session if no entries exist. Returns a response indicating no program if the user has no programs."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Today's plan retrieved successfully",
                    content = @Content(schema = @Schema(implementation = TodaysPlanResponse.class))),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in")
    })
    public ResponseEntity<TodaysPlanResponse> getTodaysPlan() {
        try {
            TodaysPlanResponse response = sessionService.getTodaysPlan();
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }
    
    @PostMapping("/api/sessions/{sessionId}/complete-workout")
    @Operation(
        summary = "Mark today's workout session as finished",
        description = "Records completion for the current day so the next planned session becomes active. " +
            "Idempotent if called again the same day for the same session."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "204", description = "Workout day recorded"),
        @ApiResponse(responseCode = "401", description = "Unauthorized"),
        @ApiResponse(responseCode = "403", description = "Session not accessible to user"),
        @ApiResponse(responseCode = "404", description = "Session not found")
    })
    public ResponseEntity<Void> completeWorkoutSession(@PathVariable Integer sessionId) {
        try {
            sessionService.completeTodaysWorkoutSession(sessionId);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            if (e.getMessage() != null && e.getMessage().contains("does not exist")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
    
    @GetMapping("/api/programs/{programId}/sessions")
    @Operation(
        summary = "Get all sessions for a program", 
        description = "Returns all sessions belonging to the specified program, ordered by order number."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Sessions retrieved successfully",
                    content = @Content(schema = @Schema(implementation = Session.class))),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in"),
        @ApiResponse(responseCode = "403", description = "Forbidden - program does not belong to user")
    })
    public ResponseEntity<List<Session>> getSessionsByProgramId(@PathVariable Integer programId) {
        try {
            List<Session> sessions = sessionService.getSessionsByProgramId(programId);
            return ResponseEntity.ok(sessions);
        } catch (RuntimeException e) {
            if (e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }
    
    @PostMapping("/api/sessions/{sessionId}/exercises")
    @Operation(
        summary = "Add an exercise to a session", 
        description = "Adds an exercise to a session by creating an exercise instance. The exercise will be automatically ordered after existing exercises in the session."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
        description = "Exercise addition request",
        required = true,
        content = @Content(
            schema = @Schema(implementation = AddExerciseToSessionRequest.class),
            examples = @ExampleObject(
                name = "Example Request",
                value = "{\"exerciseId\":1,\"sets\":3,\"reps\":10,\"load\":100.5}"
            )
        )
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "Exercise added successfully",
                    content = @Content(schema = @Schema(implementation = ExerciseInstance.class))),
        @ApiResponse(responseCode = "400", description = "Invalid input or exercise/session not found"),
        @ApiResponse(responseCode = "401", description = "Unauthorized - must be logged in"),
        @ApiResponse(responseCode = "403", description = "Forbidden - session does not belong to user")
    })
    public ResponseEntity<ExerciseInstance> addExerciseToSession(
            @PathVariable Integer sessionId,
            @Valid @RequestBody AddExerciseToSessionRequest request) {
        try {
            ExerciseInstance instance = sessionService.addExerciseToSession(
                sessionId,
                request.getExerciseId(),
                request.getSets(),
                request.getReps(),
                request.getLoad()
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(instance);
        } catch (RuntimeException e) {
            if (e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
    
    @DeleteMapping("/api/sessions/{sessionId}/exercise-instances/{exerciseInstanceId}")
    @Operation(
        summary = "Remove an exercise from a session",
        description = "Deletes a single exercise instance from a program day. Used when editing a program's exercises."
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "204", description = "Exercise removed from session"),
        @ApiResponse(responseCode = "403", description = "Forbidden"),
        @ApiResponse(responseCode = "404", description = "Session or instance not found")
    })
    public ResponseEntity<Void> deleteExerciseInstance(
            @PathVariable Integer sessionId,
            @PathVariable Integer exerciseInstanceId) {
        try {
            sessionService.deleteExerciseInstance(sessionId, exerciseInstanceId);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("does not belong")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            if (e.getMessage() != null && (e.getMessage().contains("does not exist")
                || e.getMessage().contains("not found"))) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
}

