package main.java.com.utrain.trainer_app.entity;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "User role type", example = "CLIENT", allowableValues = {"CLIENT", "TRAINER"})
public enum UserRole {
    @Schema(description = "Client user role")
    CLIENT,
    @Schema(description = "Trainer user role")
    TRAINER
}

