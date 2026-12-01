package com.utrain.trainer_app.dto;

import main.java.com.utrain.trainer_app.entity.UserRole;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to create a new user", example = "{\"name\":\"John Doe\",\"email\":\"john.doe@example.com\",\"role\":\"CLIENT\",\"password\":\"SecurePassword123!\"}")
public class CreateUserRequest {
    
    @NotBlank(message = "Name is required")
    @Schema(description = "User's full name", example = "John Doe", requiredMode = Schema.RequiredMode.REQUIRED)
    private String name;
    
    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Schema(description = "User's email address", example = "john.doe@example.com", requiredMode = Schema.RequiredMode.REQUIRED)
    private String email;
    
    @NotNull(message = "Role is required")
    @Schema(description = "User role - select CLIENT or TRAINER from dropdown", 
            example = "CLIENT", 
            requiredMode = Schema.RequiredMode.REQUIRED,
            allowableValues = {"CLIENT", "TRAINER"})
    private UserRole role;
    
    @NotBlank(message = "Password is required")
    @Schema(description = "User password (will be hashed before storage)", 
            example = "SecurePassword123!", 
            requiredMode = Schema.RequiredMode.REQUIRED)
    private String password;
}

