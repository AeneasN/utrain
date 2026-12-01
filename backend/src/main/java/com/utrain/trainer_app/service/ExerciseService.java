package com.utrain.trainer_app.service;

import com.utrain.trainer_app.dto.CsvUploadResponse;
import com.utrain.trainer_app.dto.EnumOptionDTO;
import com.utrain.trainer_app.dto.MuscleGroupDTO;
import main.java.com.utrain.trainer_app.entity.Exercise;
import com.utrain.trainer_app.enums.Difficulty;
import com.utrain.trainer_app.enums.Equipment;
import com.utrain.trainer_app.enums.MovementPattern;
import com.utrain.trainer_app.enums.MuscleGroup;
import com.utrain.trainer_app.repository.ExerciseRepository;
import com.utrain.trainer_app.util.SecurityUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ExerciseService {
    
    @Autowired
    private ExerciseRepository exerciseRepository;
    
    @Autowired
    private SecurityUtil securityUtil;
    
    @Transactional(readOnly = true)
    public List<Exercise> searchExercises(String searchTerm, Integer muscleGroupId, Integer difficultyId,
                                          Integer equipmentId, Integer movementPatternId) {
        // Normalize a blank search term to null so the query ignores it.
        String term = (searchTerm == null || searchTerm.trim().isEmpty()) ? null : searchTerm.trim();
        return exerciseRepository.searchExercisesAdvanced(term, muscleGroupId, difficultyId, equipmentId, movementPatternId);
    }
    
    @Transactional(readOnly = true)
    public List<Exercise> getExercisesByMuscleGroup(MuscleGroup muscleGroup) {
        return exerciseRepository.findByMuscleGroup(muscleGroup.getId());
    }
    
    @Transactional(readOnly = true)
    public List<Exercise> getAllExercises() {
        return exerciseRepository.findAll();
    }
    
    @Transactional
    public Exercise createExercise(String name, String description, List<Integer> primaryMuscleGroupIds,
                                   List<Integer> secondaryMuscleGroupIds, Integer difficultyId,
                                   Integer equipmentId, Integer movementPatternId) {
        // Require trainer role
        securityUtil.requireTrainer();
        
        // Validate muscle group IDs
        if (primaryMuscleGroupIds == null || primaryMuscleGroupIds.isEmpty()) {
            throw new RuntimeException("At least one primary muscle group is required");
        }
        
        // Validate all muscle group IDs exist
        for (Integer id : primaryMuscleGroupIds) {
            try {
                MuscleGroup.getById(id);
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Invalid primary muscle group ID: " + id);
            }
        }
        
        if (secondaryMuscleGroupIds != null && !secondaryMuscleGroupIds.isEmpty()) {
            for (Integer id : secondaryMuscleGroupIds) {
                try {
                    MuscleGroup.getById(id);
                } catch (IllegalArgumentException e) {
                    throw new RuntimeException("Invalid secondary muscle group ID: " + id);
                }
            }
        }
        
        // Validate optional classification IDs
        if (difficultyId != null) {
            try {
                Difficulty.getById(difficultyId);
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Invalid difficulty ID: " + difficultyId);
            }
        }
        if (equipmentId != null) {
            try {
                Equipment.getById(equipmentId);
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Invalid equipment ID: " + equipmentId);
            }
        }
        if (movementPatternId != null) {
            try {
                MovementPattern.getById(movementPatternId);
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Invalid movement pattern ID: " + movementPatternId);
            }
        }
        
        Exercise exercise = new Exercise();
        exercise.setName(name);
        exercise.setDescription(description);
        exercise.setPrimaryMuscleGroups(primaryMuscleGroupIds.toArray(new Integer[0]));
        exercise.setSecondaryMuscleGroups(secondaryMuscleGroupIds != null && !secondaryMuscleGroupIds.isEmpty() 
            ? secondaryMuscleGroupIds.toArray(new Integer[0]) 
            : null);
        exercise.setDifficulty(difficultyId);
        exercise.setEquipment(equipmentId);
        exercise.setMovementPattern(movementPatternId);
        exercise.setCreatedAt(LocalDateTime.now());
        
        return exerciseRepository.save(exercise);
    }
    
    /**
     * Bulk-import exercises from an uploaded CSV file.
     *
     * Expected header (column order is flexible, names are case-insensitive):
     *   name, description, primary_muscle_groups, secondary_muscle_groups,
     *   difficulty, equipment, movement_pattern
     *
     * Muscle group cells may contain one or more groups identified by either their
     * name (e.g. "Chest") or numeric ID (e.g. "1"), separated by '|' or ';'.
     * The difficulty, equipment, and movement_pattern cells each hold a single
     * value, given by name (e.g. "Barbell") or numeric ID, and are optional.
     * Rows that fail validation are skipped and reported individually; valid rows
     * are still imported.
     */
    @Transactional
    public CsvUploadResponse importExercisesFromCsv(MultipartFile file) {
        securityUtil.requireTrainer();

        CsvUploadResponse response = new CsvUploadResponse();

        if (file == null || file.isEmpty()) {
            throw new RuntimeException("CSV file is empty");
        }

        List<String> lines = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                lines.add(line);
            }
        } catch (IOException e) {
            throw new RuntimeException("Failed to read CSV file: " + e.getMessage());
        }

        if (lines.isEmpty()) {
            throw new RuntimeException("CSV file is empty");
        }

        // Parse and map the header row to column indices.
        List<String> header = parseCsvLine(lines.get(0));
        int nameIdx = indexOfColumn(header, "name");
        int descIdx = indexOfColumn(header, "description");
        int primaryIdx = indexOfColumn(header, "primary_muscle_groups");
        int secondaryIdx = indexOfColumn(header, "secondary_muscle_groups");
        int difficultyIdx = indexOfColumn(header, "difficulty");
        int equipmentIdx = indexOfColumn(header, "equipment");
        int movementIdx = indexOfColumn(header, "movement_pattern");

        if (nameIdx < 0) {
            throw new RuntimeException("CSV header must contain a 'name' column");
        }
        if (primaryIdx < 0) {
            throw new RuntimeException("CSV header must contain a 'primary_muscle_groups' column");
        }

        for (int i = 1; i < lines.size(); i++) {
            String raw = lines.get(i);
            int rowNumber = i + 1; // 1-based, accounting for header row

            if (raw == null || raw.trim().isEmpty()) {
                continue; // skip blank lines silently
            }

            try {
                List<String> cols = parseCsvLine(raw);

                String name = getColumn(cols, nameIdx);
                if (name == null || name.trim().isEmpty()) {
                    throw new IllegalArgumentException("Missing exercise name");
                }
                name = name.trim();

                String description = descIdx >= 0 ? getColumn(cols, descIdx) : null;
                if (description != null) {
                    description = description.trim();
                    if (description.isEmpty()) {
                        description = null;
                    }
                }

                List<Integer> primaryIds = parseMuscleGroupCell(getColumn(cols, primaryIdx), "primary");
                if (primaryIds.isEmpty()) {
                    throw new IllegalArgumentException("At least one primary muscle group is required");
                }

                List<Integer> secondaryIds = secondaryIdx >= 0
                        ? parseMuscleGroupCell(getColumn(cols, secondaryIdx), "secondary")
                        : new ArrayList<>();

                Integer difficultyId = difficultyIdx >= 0
                        ? parseDifficultyCell(getColumn(cols, difficultyIdx))
                        : null;
                Integer equipmentId = equipmentIdx >= 0
                        ? parseEquipmentCell(getColumn(cols, equipmentIdx))
                        : null;
                Integer movementPatternId = movementIdx >= 0
                        ? parseMovementPatternCell(getColumn(cols, movementIdx))
                        : null;

                Exercise exercise = new Exercise();
                exercise.setName(name);
                exercise.setDescription(description);
                exercise.setPrimaryMuscleGroups(primaryIds.toArray(new Integer[0]));
                exercise.setSecondaryMuscleGroups(secondaryIds.isEmpty()
                        ? null
                        : secondaryIds.toArray(new Integer[0]));
                exercise.setDifficulty(difficultyId);
                exercise.setEquipment(equipmentId);
                exercise.setMovementPattern(movementPatternId);
                exercise.setCreatedAt(LocalDateTime.now());

                exerciseRepository.save(exercise);

                response.getCreatedExercises().add(name);
                response.setCreatedCount(response.getCreatedCount() + 1);
            } catch (Exception e) {
                response.getErrors().add("Row " + rowNumber + ": " + e.getMessage());
                response.setErrorCount(response.getErrorCount() + 1);
            }
        }

        return response;
    }

    /**
     * Resolve a muscle-group cell into a list of valid muscle group IDs.
     * Each token may be a numeric ID or a muscle group name; tokens are
     * separated by '|' or ';'.
     */
    private List<Integer> parseMuscleGroupCell(String cell, String label) {
        List<Integer> ids = new ArrayList<>();
        if (cell == null || cell.trim().isEmpty()) {
            return ids;
        }

        for (String token : cell.split("[|;]")) {
            String trimmed = token.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            MuscleGroup group;
            try {
                if (trimmed.matches("\\d+")) {
                    group = MuscleGroup.getById(Integer.parseInt(trimmed));
                } else {
                    group = MuscleGroup.getByName(trimmed);
                }
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException(
                        "Invalid " + label + " muscle group: '" + trimmed + "'");
            }
            if (!ids.contains(group.getId())) {
                ids.add(group.getId());
            }
        }
        return ids;
    }

    /**
     * Resolve a single difficulty cell (name or numeric ID) into its ID, or
     * null if the cell is blank.
     */
    private Integer parseDifficultyCell(String cell) {
        if (cell == null || cell.trim().isEmpty()) {
            return null;
        }
        String trimmed = cell.trim();
        try {
            return trimmed.matches("\\d+")
                    ? Difficulty.getById(Integer.parseInt(trimmed)).getId()
                    : Difficulty.getByName(trimmed).getId();
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid difficulty: '" + trimmed + "'");
        }
    }

    /**
     * Resolve a single equipment cell (name or numeric ID) into its ID, or
     * null if the cell is blank.
     */
    private Integer parseEquipmentCell(String cell) {
        if (cell == null || cell.trim().isEmpty()) {
            return null;
        }
        String trimmed = cell.trim();
        try {
            return trimmed.matches("\\d+")
                    ? Equipment.getById(Integer.parseInt(trimmed)).getId()
                    : Equipment.getByName(trimmed).getId();
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid equipment: '" + trimmed + "'");
        }
    }

    /**
     * Resolve a single movement-pattern cell (name or numeric ID) into its ID,
     * or null if the cell is blank.
     */
    private Integer parseMovementPatternCell(String cell) {
        if (cell == null || cell.trim().isEmpty()) {
            return null;
        }
        String trimmed = cell.trim();
        try {
            return trimmed.matches("\\d+")
                    ? MovementPattern.getById(Integer.parseInt(trimmed)).getId()
                    : MovementPattern.getByName(trimmed).getId();
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid movement pattern: '" + trimmed + "'");
        }
    }

    /**
     * Find the index of a column in the header by name (case-insensitive,
     * ignoring surrounding whitespace).
     */
    private int indexOfColumn(List<String> header, String columnName) {
        for (int i = 0; i < header.size(); i++) {
            if (header.get(i) != null && header.get(i).trim().equalsIgnoreCase(columnName)) {
                return i;
            }
        }
        return -1;
    }

    private String getColumn(List<String> cols, int idx) {
        if (idx < 0 || idx >= cols.size()) {
            return null;
        }
        return cols.get(idx);
    }

    /**
     * Minimal RFC-4180-style CSV line parser supporting quoted fields,
     * embedded commas, and escaped double quotes ("").
     */
    private List<String> parseCsvLine(String line) {
        List<String> result = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (inQuotes) {
                if (c == '"') {
                    if (i + 1 < line.length() && line.charAt(i + 1) == '"') {
                        current.append('"');
                        i++; // skip escaped quote
                    } else {
                        inQuotes = false;
                    }
                } else {
                    current.append(c);
                }
            } else {
                if (c == '"') {
                    inQuotes = true;
                } else if (c == ',') {
                    result.add(current.toString());
                    current.setLength(0);
                } else {
                    current.append(c);
                }
            }
        }
        result.add(current.toString());
        return result;
    }

    @Transactional
    public void deleteExercise(Integer exerciseId) {
        if (!exerciseRepository.existsById(exerciseId)) {
            throw new RuntimeException("Exercise with id " + exerciseId + " does not exist");
        }
        // Check if exercise is being used in any exercise instances
        Exercise exercise = exerciseRepository.findById(exerciseId)
                .orElseThrow(() -> new RuntimeException("Exercise with id " + exerciseId + " does not exist"));
        
        // Note: Cascade delete will handle exercise_instances, but we might want to warn if in use
        exerciseRepository.deleteById(exerciseId);
    }
    
    @Transactional(readOnly = true)
    public List<MuscleGroupDTO> getAllMuscleGroups() {
        return Arrays.stream(MuscleGroup.values())
                .map(mg -> new MuscleGroupDTO(mg.getId(), mg.getName()))
                .collect(Collectors.toList());
    }
    
    public List<EnumOptionDTO> getAllDifficulties() {
        return Arrays.stream(Difficulty.values())
                .map(d -> new EnumOptionDTO(d.getId(), d.getName()))
                .collect(Collectors.toList());
    }
    
    public List<EnumOptionDTO> getAllEquipment() {
        return Arrays.stream(Equipment.values())
                .map(e -> new EnumOptionDTO(e.getId(), e.getName()))
                .collect(Collectors.toList());
    }
    
    public List<EnumOptionDTO> getAllMovementPatterns() {
        return Arrays.stream(MovementPattern.values())
                .map(m -> new EnumOptionDTO(m.getId(), m.getName()))
                .collect(Collectors.toList());
    }
}

