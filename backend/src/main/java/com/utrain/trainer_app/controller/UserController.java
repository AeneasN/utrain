package com.utrain.trainer_app.controller;

import com.utrain.trainer_app.dto.CreateUserRequest;
import main.java.com.utrain.trainer_app.entity.User;
import com.utrain.trainer_app.service.UserService;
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
@RequestMapping("/api/users")
@Tag(name = "Users", description = "User management endpoints")
public class UserController {
    
    @Autowired
    private UserService userService;
    
    @PostMapping
    @Operation(
        summary = "Create a new user", 
        description = "Creates a new user with the provided name, email, role, and password. The password will be securely hashed before storage."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
        description = "User creation request",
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
        @ApiResponse(responseCode = "201", description = "User created successfully",
                    content = @Content(schema = @Schema(implementation = User.class))),
        @ApiResponse(responseCode = "400", description = "Invalid input or email already exists")
    })
    public ResponseEntity<User> createUser(@Valid @RequestBody CreateUserRequest request) {
        try {
            User user = userService.createUser(
                request.getName(),
                request.getEmail(),
                request.getRole(),
                request.getPassword()
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(user);
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }
}

