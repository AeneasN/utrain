package com.utrain.trainer_app.enums;

/**
 * Difficulty level for an exercise.
 * Each level has a unique integer ID for database storage.
 */
public enum Difficulty {
    BEGINNER(1, "Beginner"),
    INTERMEDIATE(2, "Intermediate"),
    ADVANCED(3, "Advanced");

    private final int id;
    private final String name;

    Difficulty(int id, String name) {
        this.id = id;
        this.name = name;
    }

    public int getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    /**
     * Get Difficulty by ID
     */
    public static Difficulty getById(int id) {
        for (Difficulty value : values()) {
            if (value.id == id) {
                return value;
            }
        }
        throw new IllegalArgumentException("No difficulty found with id: " + id);
    }

    /**
     * Get Difficulty by name (case-insensitive)
     */
    public static Difficulty getByName(String name) {
        for (Difficulty value : values()) {
            if (value.name.equalsIgnoreCase(name)) {
                return value;
            }
        }
        throw new IllegalArgumentException("No difficulty found with name: " + name);
    }
}
