package com.utrain.trainer_app.service;

import com.utrain.trainer_app.dto.CsvUploadResponse;
import com.utrain.trainer_app.enums.Difficulty;
import com.utrain.trainer_app.enums.Equipment;
import com.utrain.trainer_app.enums.MovementPattern;
import com.utrain.trainer_app.enums.MuscleGroup;
import com.utrain.trainer_app.repository.ExerciseRepository;
import com.utrain.trainer_app.util.SecurityUtil;
import main.java.com.utrain.trainer_app.entity.Exercise;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ExerciseServiceTest {

    @Mock private ExerciseRepository exerciseRepository;
    @Mock private SecurityUtil securityUtil;

    @InjectMocks private ExerciseService exerciseService;

    private static MockMultipartFile csv(String content) {
        return new MockMultipartFile("file", "exercises.csv", "text/csv",
                content.getBytes(StandardCharsets.UTF_8));
    }

    private List<Exercise> savedExercises(int expectedCount) {
        ArgumentCaptor<Exercise> captor = ArgumentCaptor.forClass(Exercise.class);
        verify(exerciseRepository, times(expectedCount)).save(captor.capture());
        return captor.getAllValues();
    }

    @Nested
    class CsvImport {

        @Test
        void importsRowsUsingNamesOrIds() {
            String content = """
                    name,description,primary_muscle_groups,secondary_muscle_groups,difficulty,equipment,movement_pattern
                    Bench Press,Flat barbell press,Chest,Triceps|Front Delt,%s,%s,%s
                    Barbell Row,,2,10;Rear Delt,,,
                    """.formatted(Difficulty.values()[0].getName(), Equipment.values()[0].getName(),
                    MovementPattern.values()[0].getName());

            CsvUploadResponse result = exerciseService.importExercisesFromCsv(csv(content));

            assertThat(result.getCreatedCount()).isEqualTo(2);
            assertThat(result.getErrorCount()).isZero();
            assertThat(result.getCreatedExercises()).containsExactly("Bench Press", "Barbell Row");

            List<Exercise> saved = savedExercises(2);
            Exercise bench = saved.get(0);
            assertThat(bench.getPrimaryMuscleGroups()).containsExactly(MuscleGroup.CHEST.getId());
            assertThat(bench.getSecondaryMuscleGroups())
                    .containsExactly(MuscleGroup.TRICEPS.getId(), MuscleGroup.FRONT_DELT.getId());
            assertThat(bench.getDifficulty()).isEqualTo(Difficulty.values()[0].getId());
            assertThat(bench.getEquipment()).isEqualTo(Equipment.values()[0].getId());
            assertThat(bench.getMovementPattern()).isEqualTo(MovementPattern.values()[0].getId());

            Exercise row = saved.get(1);
            assertThat(row.getDescription()).isNull();
            assertThat(row.getPrimaryMuscleGroups()).containsExactly(MuscleGroup.BACK.getId());
            assertThat(row.getSecondaryMuscleGroups())
                    .containsExactly(MuscleGroup.BICEPS.getId(), MuscleGroup.REAR_DELT.getId());
            assertThat(row.getDifficulty()).isNull();
        }

        @Test
        void badRowsAreReportedButValidRowsStillImport() {
            String content = """
                    name,primary_muscle_groups,difficulty
                    Squat,Quads,
                    ,Chest,
                    Curl,Bicep,
                    Deadlift,,
                    Lunge,Glutes,NotADifficulty

                    Plank,Abs,
                    """;

            CsvUploadResponse result = exerciseService.importExercisesFromCsv(csv(content));

            assertThat(result.getCreatedExercises()).containsExactly("Squat", "Plank");
            assertThat(result.getErrorCount()).isEqualTo(4);
            assertThat(result.getErrors()).containsExactly(
                    "Row 3: Missing exercise name",
                    "Row 4: Invalid primary muscle group: 'Bicep'",
                    "Row 5: At least one primary muscle group is required",
                    "Row 6: Invalid difficulty: 'NotADifficulty'");
        }

        @Test
        void headerIsCaseInsensitiveAndColumnOrderIsFlexible() {
            String content = """
                    PRIMARY_MUSCLE_GROUPS , Name
                    Hamstrings,Romanian Deadlift
                    """;

            CsvUploadResponse result = exerciseService.importExercisesFromCsv(csv(content));

            assertThat(result.getCreatedExercises()).containsExactly("Romanian Deadlift");
        }

        @Test
        void quotedFieldsMayContainCommasAndEscapedQuotes() {
            String content = "name,description,primary_muscle_groups\n"
                    + "\"Press, Overhead\",\"Keep ribs \"\"down\"\"\",Front Delt|Side Delt\n";

            exerciseService.importExercisesFromCsv(csv(content));

            Exercise saved = savedExercises(1).get(0);
            assertThat(saved.getName()).isEqualTo("Press, Overhead");
            assertThat(saved.getDescription()).isEqualTo("Keep ribs \"down\"");
            assertThat(saved.getPrimaryMuscleGroups()).hasSize(2);
        }

        @Test
        void duplicateMuscleGroupsAreCollapsed() {
            exerciseService.importExercisesFromCsv(csv("name,primary_muscle_groups\nDip,Chest|1|chest\n"));

            assertThat(savedExercises(1).get(0).getPrimaryMuscleGroups()).containsExactly(MuscleGroup.CHEST.getId());
        }

        @Test
        void rejectsMissingRequiredHeaders() {
            assertThatThrownBy(() -> exerciseService.importExercisesFromCsv(csv("description,primary_muscle_groups\n")))
                    .hasMessageContaining("'name' column");
            assertThatThrownBy(() -> exerciseService.importExercisesFromCsv(csv("name,description\n")))
                    .hasMessageContaining("'primary_muscle_groups' column");
        }

        @Test
        void rejectsEmptyFile() {
            assertThatThrownBy(() -> exerciseService.importExercisesFromCsv(csv("")))
                    .hasMessageContaining("empty");
            assertThatThrownBy(() -> exerciseService.importExercisesFromCsv(null))
                    .hasMessageContaining("empty");
        }

        @Test
        void requiresTrainerRole() {
            doThrow(new RuntimeException("This operation requires trainer role")).when(securityUtil).requireTrainer();

            assertThatThrownBy(() -> exerciseService.importExercisesFromCsv(csv("name,primary_muscle_groups\nX,Chest\n")))
                    .hasMessageContaining("trainer role");
            verifyNoInteractions(exerciseRepository);
        }
    }

    @Nested
    class CreateExercise {

        @Test
        void savesValidExercise() {
            when(exerciseRepository.save(any(Exercise.class))).thenAnswer(inv -> inv.getArgument(0));

            Exercise created = exerciseService.createExercise("Pull Up", "Bodyweight",
                    List.of(MuscleGroup.BACK.getId()), List.of(MuscleGroup.BICEPS.getId()),
                    Difficulty.values()[0].getId(), Equipment.values()[0].getId(),
                    MovementPattern.values()[0].getId());

            assertThat(created.getName()).isEqualTo("Pull Up");
            assertThat(created.getPrimaryMuscleGroups()).containsExactly(MuscleGroup.BACK.getId());
            assertThat(created.getSecondaryMuscleGroups()).containsExactly(MuscleGroup.BICEPS.getId());
            assertThat(created.getCreatedAt()).isNotNull();
        }

        @Test
        void emptySecondaryGroupsAreStoredAsNull() {
            when(exerciseRepository.save(any(Exercise.class))).thenAnswer(inv -> inv.getArgument(0));

            Exercise created = exerciseService.createExercise("Plank", null,
                    List.of(MuscleGroup.ABS.getId()), List.of(), null, null, null);

            assertThat(created.getSecondaryMuscleGroups()).isNull();
        }

        @Test
        void requiresAPrimaryMuscleGroup() {
            assertThatThrownBy(() -> exerciseService.createExercise("X", null, List.of(), null, null, null, null))
                    .hasMessageContaining("primary muscle group is required");
        }

        @Test
        void rejectsUnknownIds() {
            assertThatThrownBy(() -> exerciseService.createExercise("X", null, List.of(999), null, null, null, null))
                    .hasMessageContaining("Invalid primary muscle group ID: 999");
            assertThatThrownBy(() -> exerciseService.createExercise("X", null, List.of(1), List.of(999), null, null, null))
                    .hasMessageContaining("Invalid secondary muscle group ID: 999");
            assertThatThrownBy(() -> exerciseService.createExercise("X", null, List.of(1), null, 999, null, null))
                    .hasMessageContaining("Invalid difficulty ID");
            assertThatThrownBy(() -> exerciseService.createExercise("X", null, List.of(1), null, null, 999, null))
                    .hasMessageContaining("Invalid equipment ID");
            assertThatThrownBy(() -> exerciseService.createExercise("X", null, List.of(1), null, null, null, 999))
                    .hasMessageContaining("Invalid movement pattern ID");
            verify(exerciseRepository, never()).save(any());
        }
    }

    @Test
    void search_normalizesBlankTermToNull() {
        exerciseService.searchExercises("   ", 1, null, null, null);
        verify(exerciseRepository).searchExercisesAdvanced(null, 1, null, null, null);

        exerciseService.searchExercises("  bench ", null, 2, 3, 4);
        verify(exerciseRepository).searchExercisesAdvanced("bench", null, 2, 3, 4);
    }

    @Test
    void lookupListsMirrorEnums() {
        assertThat(exerciseService.getAllMuscleGroups()).hasSize(MuscleGroup.values().length);
        assertThat(exerciseService.getAllDifficulties()).hasSize(Difficulty.values().length);
        assertThat(exerciseService.getAllEquipment()).hasSize(Equipment.values().length);
        assertThat(exerciseService.getAllMovementPatterns()).hasSize(MovementPattern.values().length);
    }

    @Test
    void getByMuscleGroup_queriesById() {
        exerciseService.getExercisesByMuscleGroup(MuscleGroup.QUADS);
        verify(exerciseRepository).findByMuscleGroup(MuscleGroup.QUADS.getId());
    }

    @Test
    void deleteExercise_failsForUnknownId() {
        when(exerciseRepository.existsById(5)).thenReturn(false);

        assertThatThrownBy(() -> exerciseService.deleteExercise(5)).hasMessageContaining("does not exist");
        verify(exerciseRepository, never()).deleteById(any());
    }

    @Test
    void deleteExercise_deletesExisting() {
        when(exerciseRepository.existsById(5)).thenReturn(true);
        when(exerciseRepository.findById(5)).thenReturn(Optional.of(new Exercise()));

        exerciseService.deleteExercise(5);

        verify(exerciseRepository).deleteById(5);
    }
}
