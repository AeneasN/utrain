package com.utrain.trainer_app.enums;

/**
 * Equipment used to perform an exercise.
 * Each piece of equipment has a unique integer ID for database storage.
 */
public enum Equipment {
    BARBELL(1, "Barbell"),
    DUMBBELL(2, "Dumbbell"),
    CABLE(3, "Cable"),
    MACHINE(4, "Machine"),
    KETTLEBELL(5, "Kettlebell"),
    EZ_BAR(6, "EZ Bar"),
    SMITH_MACHINE(7, "Smith Machine"),
    BAND(8, "Band"),
    TRAP_BAR(9, "Trap Bar"),
    BODYWEIGHT(10, "Bodyweight"),
    OTHER(11, "Other");

    private final int id;
    private final String name;

    Equipment(int id, String name) {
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
     * Get Equipment by ID
     */
    public static Equipment getById(int id) {
        for (Equipment value : values()) {
            if (value.id == id) {
                return value;
            }
        }
        throw new IllegalArgumentException("No equipment found with id: " + id);
    }

    /**
     * Get Equipment by name (case-insensitive)
     */
    public static Equipment getByName(String name) {
        for (Equipment value : values()) {
            if (value.name.equalsIgnoreCase(name)) {
                return value;
            }
        }
        throw new IllegalArgumentException("No equipment found with name: " + name);
    }
}
