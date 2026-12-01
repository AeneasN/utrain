package com.utrain.trainer_app.controller;

import com.utrain.trainer_app.dto.AuthResponse;
import com.utrain.trainer_app.dto.LoginRequest;
import com.utrain.trainer_app.dto.CreateUserRequest;
import main.java.com.utrain.trainer_app.entity.User;
import com.utrain.trainer_app.service.UserService;
import com.utrain.trainer_app.util.JwtUtil;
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

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "User authentication endpoints")
public class AuthController {
    
    @Autowired
    private UserService userService;
    
    @Autowired
    private JwtUtil jwtUtil;
    
    @PostMapping("/register")
    @Operation(
        summary = "Register a new user",
        description = "Creates a new user account and automatically logs them in by returning a JWT token."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
        description = "User registration request",
        required = true,
        content = @Content(
            schema = @Schema(implementation = CreateUserRequest.class),
            examples = @ExampleObject(
                name = "Example Request",
                value = "{\"name\":\"John Doe\",\"email\":\"john.doe@example.com\",\"role\":\"CLIENT\",\"password\":\"SecurePassword123!\"}"
            )
        )
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "User created and logged in successfully",
                    content = @Content(schema = @Schema(implementation = AuthResponse.class))),
        @ApiResponse(responseCode = "400", description = "Invalid input or email already exists")
    })
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody CreateUserRequest request) {
        try {
            User user = userService.createUser(
                request.getName(),
                request.getEmail(),
                request.getRole(),
                request.getPassword()
            );
            
            // Generate JWT token (auto-login)
            String token = jwtUtil.generateToken(user.getId(), user.getEmail());
            
            AuthResponse response = new AuthResponse(token, user, "Bearer");
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
    
    @PostMapping("/login")
    @Operation(
        summary = "Login user",
        description = "Authenticates a user with email and password, returns JWT token."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
        description = "Login request",
        required = true,
        content = @Content(
            schema = @Schema(implementation = LoginRequest.class),
            examples = @ExampleObject(
                name = "Example Request",
                value = "{\"email\":\"john.doe@example.com\",\"password\":\"SecurePassword123!\"}"
            )
        )
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Login successful",
                    content = @Content(schema = @Schema(implementation = AuthResponse.class))),
        @ApiResponse(responseCode = "401", description = "Invalid credentials")
    })
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        try {
            User user = userService.authenticateUser(request.getEmail(), request.getPassword());
            
            // Generate JWT token
            String token = jwtUtil.generateToken(user.getId(), user.getEmail());
            
            AuthResponse response = new AuthResponse(token, user, "Bearer");
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }
}

