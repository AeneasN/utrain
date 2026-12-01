package com.utrain.trainer_app.enums;

/**
 * Muscle group enumeration for exercise categorization.
 * Each muscle group has a unique integer ID for database storage.
 * Used in exercises table as arrays of integers for primary and secondary muscle groups.
 */
public enum MuscleGroup {
    CHEST(1, "Chest"),
    BACK(2, "Back"),
    ABS(3, "Abs"),
    TRAPS(4, "Traps"),
    TRICEPS(5, "Triceps"),
    FOREARM(6, "Forearm"),
    CALVES(7, "Calves"),
    FRONT_DELT(8, "Front Delt"),
    GLUTES(9, "Glutes"),
    BICEPS(10, "Biceps"),
    QUADS(11, "Quads"),
    HAMSTRINGS(12, "Hamstrings"),
    SIDE_DELT(13, "Side Delt"),
    REAR_DELT(14, "Rear Delt");
    
    private final int id;
    private final String name;
    
    MuscleGroup(int id, String name) {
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
     * Get MuscleGroup by ID
     */
    public static MuscleGroup getById(int id) {
        for (MuscleGroup group : values()) {
            if (group.id == id) {
                return group;
            }
        }
        throw new IllegalArgumentException("No muscle group found with id: " + id);
    }
    
    /**
     * Get MuscleGroup by name (case-insensitive)
     */
    public static MuscleGroup getByName(String name) {
        for (MuscleGroup group : values()) {
            if (group.name.equalsIgnoreCase(name)) {
                return group;
            }
        }
        throw new IllegalArgumentException("No muscle group found with name: " + name);
    }
}

