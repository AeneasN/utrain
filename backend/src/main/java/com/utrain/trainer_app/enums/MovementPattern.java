package com.utrain.trainer_app.enums;

/**
 * Movement pattern that an exercise primarily trains.
 * Each pattern has a unique integer ID for database storage.
 */
public enum MovementPattern {
    HORIZONTAL_PUSH(1, "Horizontal Push"),
    HORIZONTAL_PULL(2, "Horizontal Pull"),
    VERTICAL_PUSH(3, "Vertical Push"),
    VERTICAL_PULL(4, "Vertical Pull"),
    SQUAT(5, "Squat"),
    HINGE(6, "Hinge"),
    LUNGE(7, "Lunge"),
    SPINAL_EXTENSION(8, "Spinal Extension"),
    SPINAL_FLEXION(9, "Spinal Flexion"),
    TRUNK_ROTATION(10, "Trunk Rotation"),
    ANTI_ROTATION(11, "Anti Rotation"),
    LATERAL_FLEXION(12, "Lateral Flexion"),
    ANTI_LATERAL_FLEXION(13, "Anti Lateral Flexion"),
    ANTI_EXTENSION(14, "Anti Extension");

    private final int id;
    private final String name;

    MovementPattern(int id, String name) {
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
     * Get MovementPattern by ID
     */
    public static MovementPattern getById(int id) {
        for (MovementPattern value : values()) {
            if (value.id == id) {
                return value;
            }
        }
        throw new IllegalArgumentException("No movement pattern found with id: " + id);
    }

    /**
     * Get MovementPattern by name (case-insensitive)
     */
    public static MovementPattern getByName(String name) {
        for (MovementPattern value : values()) {
            if (value.name.equalsIgnoreCase(name)) {
                return value;
            }
        }
        throw new IllegalArgumentException("No movement pattern found with name: " + name);
    }
}
