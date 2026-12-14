package com.utrain.trainer_app.service;

import com.utrain.trainer_app.dto.SessionDTO;
import com.utrain.trainer_app.dto.TodaysPlanResponse;
import com.utrain.trainer_app.repository.ClientRepository;
import com.utrain.trainer_app.repository.ExerciseInstanceRepository;
import com.utrain.trainer_app.repository.ExerciseRepository;
import com.utrain.trainer_app.repository.ProgramRepository;
import com.utrain.trainer_app.repository.SessionRepository;
import com.utrain.trainer_app.repository.WorkoutSessionRepository;
import com.utrain.trainer_app.util.SecurityUtil;
import main.java.com.utrain.trainer_app.entity.Client;
import main.java.com.utrain.trainer_app.entity.Exercise;
import main.java.com.utrain.trainer_app.entity.ExerciseInstance;
import main.java.com.utrain.trainer_app.entity.Program;
import main.java.com.utrain.trainer_app.entity.Session;
import main.java.com.utrain.trainer_app.entity.WorkoutSession;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.context.ApplicationContext;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT) // shared ownership stubs aren't used by every test
class SessionServiceTest {

    private static final int USER_ID = 7;
    private static final int PROGRAM_ID = 42;
    private static final int CLIENT_ID = 1;

    @Mock private SessionRepository sessionRepository;
    @Mock private ProgramRepository programRepository;
    @Mock private ClientRepository clientRepository;
    @Mock private ApplicationContext applicationContext;
    @Mock private SecurityUtil securityUtil;
    @Mock private WorkoutSessionRepository workoutSessionRepository;
    @Mock private ExerciseInstanceRepository exerciseInstanceRepository;
    @Mock private ExerciseRepository exerciseRepository;
    @Mock private ProgramService programService;

    @InjectMocks private SessionService sessionService;

    @BeforeEach
    void setUp() {
        when(securityUtil.requireAuthenticatedUserId()).thenReturn(USER_ID);
        when(applicationContext.getBean(ProgramService.class)).thenReturn(programService);
        when(programService.isProgramOwnedByUser(PROGRAM_ID, USER_ID)).thenReturn(true);
    }

    private static Session session(int id, int order) {
        Session s = new Session();
        s.setId(id);
        s.setProgramId(PROGRAM_ID);
        s.setName("Day " + order);
        s.setOrderNumber(order);
        return s;
    }

    private static Program program(int id) {
        Program p = new Program();
        p.setId(id);
        p.setClientId(CLIENT_ID);
        return p;
    }

    private static WorkoutSession completed(int sessionId) {
        WorkoutSession ws = new WorkoutSession();
        ws.setSessionId(sessionId);
        return ws;
    }

    /** A three-day program: sessions 100 (Day 1), 101 (Day 2), 102 (Day 3). */
    private List<Session> threeDayProgram() {
        List<Session> days = List.of(session(100, 1), session(101, 2), session(102, 3));
        when(programRepository.findByUserId(USER_ID)).thenReturn(List.of(program(PROGRAM_ID)));
        when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.empty());
        when(sessionRepository.findByProgramIdOrderByOrderNumber(PROGRAM_ID)).thenReturn(days);
        days.forEach(d -> when(sessionRepository.findById(d.getId())).thenReturn(Optional.of(d)));
        return days;
    }

    @Nested
    class TodaysPlan {

        @Test
        void noPrograms_returnsNoProgram() {
            when(programRepository.findByUserId(USER_ID)).thenReturn(List.of());

            TodaysPlanResponse plan = sessionService.getTodaysPlan();

            assertThat(plan.isHasProgram()).isFalse();
            assertThat(plan.getSession()).isNull();
        }

        @Test
        void programWithNoSessions_returnsNoProgram() {
            when(programRepository.findByUserId(USER_ID)).thenReturn(List.of(program(PROGRAM_ID)));
            when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.empty());
            when(sessionRepository.findByProgramIdOrderByOrderNumber(PROGRAM_ID)).thenReturn(List.of());

            assertThat(sessionService.getTodaysPlan().isHasProgram()).isFalse();
        }

        @Test
        void noWorkoutsYet_startsAtDayOne() {
            threeDayProgram();
            when(workoutSessionRepository.findByUserIdAndProgramIdOrderByDateDesc(USER_ID, PROGRAM_ID))
                    .thenReturn(List.of());

            TodaysPlanResponse plan = sessionService.getTodaysPlan();

            assertThat(plan.isHasProgram()).isTrue();
            assertThat(plan.getSession().getName()).isEqualTo("Day 1");
        }

        @Test
        void advancesToDayAfterMostRecentWorkout() {
            threeDayProgram();
            when(workoutSessionRepository.findByUserIdAndProgramIdOrderByDateDesc(USER_ID, PROGRAM_ID))
                    .thenReturn(List.of(completed(101), completed(100)));

            assertThat(sessionService.getTodaysPlan().getSession().getName()).isEqualTo("Day 3");
        }

        @Test
        void wrapsBackToDayOneAfterFinalDay() {
            threeDayProgram();
            when(workoutSessionRepository.findByUserIdAndProgramIdOrderByDateDesc(USER_ID, PROGRAM_ID))
                    .thenReturn(List.of(completed(102)));

            assertThat(sessionService.getTodaysPlan().getSession().getName()).isEqualTo("Day 1");
        }

        @Test
        void completedSessionWasDeleted_fallsBackToDayOne() {
            threeDayProgram();
            when(workoutSessionRepository.findByUserIdAndProgramIdOrderByDateDesc(USER_ID, PROGRAM_ID))
                    .thenReturn(List.of(completed(999)));
            when(sessionRepository.findById(999)).thenReturn(Optional.empty());

            assertThat(sessionService.getTodaysPlan().getSession().getName()).isEqualTo("Day 1");
        }

        @Test
        void usesStoredActiveProgramRatherThanNewest() {
            Program newest = program(50);
            Program active = program(PROGRAM_ID);
            Client client = new Client();
            client.setActiveProgramId(PROGRAM_ID);
            when(programRepository.findByUserId(USER_ID)).thenReturn(List.of(newest, active));
            when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.of(client));
            when(sessionRepository.findByProgramIdOrderByOrderNumber(PROGRAM_ID))
                    .thenReturn(List.of(session(100, 1)));
            when(workoutSessionRepository.findByUserIdAndProgramIdOrderByDateDesc(USER_ID, PROGRAM_ID))
                    .thenReturn(List.of());

            assertThat(sessionService.getTodaysPlan().getSession().getProgramId()).isEqualTo(PROGRAM_ID);
            verify(sessionRepository, never()).findByProgramIdOrderByOrderNumber(50);
        }

        @Test
        void exercisesAreReturnedInOrder() {
            Session day1 = session(100, 1);
            Exercise squat = new Exercise();
            squat.setName("Squat");
            ExerciseInstance second = instance(2, 2, null);
            ExerciseInstance first = instance(1, 1, squat);
            day1.setExerciseInstances(new ArrayList<>(List.of(second, first)));
            when(programRepository.findByUserId(USER_ID)).thenReturn(List.of(program(PROGRAM_ID)));
            when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.empty());
            when(sessionRepository.findByProgramIdOrderByOrderNumber(PROGRAM_ID)).thenReturn(List.of(day1));
            when(workoutSessionRepository.findByUserIdAndProgramIdOrderByDateDesc(USER_ID, PROGRAM_ID))
                    .thenReturn(List.of());

            List<SessionDTO.ExerciseInfoDTO> exercises = sessionService.getTodaysPlan().getSession().getExercises();

            assertThat(exercises).extracting(SessionDTO.ExerciseInfoDTO::getOrderNumber).containsExactly(1, 2);
            assertThat(exercises.get(0).getExerciseName()).isEqualTo("Squat");
            assertThat(exercises.get(1).getExerciseName()).isNull();
        }
    }

    private static ExerciseInstance instance(int id, int order, Exercise exercise) {
        ExerciseInstance ei = new ExerciseInstance();
        ei.setId(id);
        ei.setExerciseId(id);
        ei.setSessionId(100);
        ei.setOrderNumber(order);
        ei.setSets(3);
        ei.setReps(10);
        ei.setExercise(exercise);
        return ei;
    }

    @Nested
    class CompleteWorkout {

        @Test
        void recordsWorkoutForToday() {
            when(sessionRepository.findById(100)).thenReturn(Optional.of(session(100, 1)));
            when(programRepository.findById(PROGRAM_ID)).thenReturn(Optional.of(program(PROGRAM_ID)));

            sessionService.completeTodaysWorkoutSession(100);

            ArgumentCaptor<WorkoutSession> captor = ArgumentCaptor.forClass(WorkoutSession.class);
            verify(workoutSessionRepository).save(captor.capture());
            assertThat(captor.getValue().getSessionId()).isEqualTo(100);
            assertThat(captor.getValue().getClientId()).isEqualTo(CLIENT_ID);
            assertThat(captor.getValue().getSessionDate()).isEqualTo(LocalDate.now());
        }

        @Test
        void isIdempotentWithinTheSameDay() {
            when(sessionRepository.findById(100)).thenReturn(Optional.of(session(100, 1)));
            when(programRepository.findById(PROGRAM_ID)).thenReturn(Optional.of(program(PROGRAM_ID)));
            when(workoutSessionRepository.existsByClientIdAndProgramIdAndSessionIdAndSessionDate(
                    CLIENT_ID, PROGRAM_ID, 100, LocalDate.now())).thenReturn(true);

            sessionService.completeTodaysWorkoutSession(100);

            verify(workoutSessionRepository, never()).save(any());
        }

        @Test
        void rejectsSessionOwnedBySomeoneElse() {
            Session foreign = session(100, 1);
            foreign.setProgramId(77);
            when(sessionRepository.findById(100)).thenReturn(Optional.of(foreign));

            assertThatThrownBy(() -> sessionService.completeTodaysWorkoutSession(100))
                    .hasMessageContaining("does not belong");
            verify(workoutSessionRepository, never()).save(any());
        }
    }

    @Nested
    class SessionCrud {

        @Test
        void createSession_appendsAfterLastOrderNumber() {
            when(sessionRepository.findByProgramIdOrderByOrderNumber(PROGRAM_ID))
                    .thenReturn(List.of(session(100, 1), session(101, 2)));
            when(sessionRepository.save(any(Session.class))).thenAnswer(inv -> inv.getArgument(0));

            Session created = sessionService.createSession(PROGRAM_ID, "  ");

            assertThat(created.getOrderNumber()).isEqualTo(3);
            assertThat(created.getName()).isEqualTo("Session 3");
        }

        @Test
        void createSession_firstSessionUsesGivenName() {
            when(sessionRepository.findByProgramIdOrderByOrderNumber(PROGRAM_ID)).thenReturn(List.of());
            when(sessionRepository.save(any(Session.class))).thenAnswer(inv -> inv.getArgument(0));

            Session created = sessionService.createSession(PROGRAM_ID, "Upper");

            assertThat(created.getOrderNumber()).isEqualTo(1);
            assertThat(created.getName()).isEqualTo("Upper");
        }

        @Test
        void createSession_rejectsForeignProgram() {
            assertThatThrownBy(() -> sessionService.createSession(77, "X"))
                    .hasMessageContaining("does not belong");
            verify(sessionRepository, never()).save(any());
        }

        @Test
        void getSessionById_returnsDtoForOwner() {
            when(sessionRepository.findById(100)).thenReturn(Optional.of(session(100, 1)));

            SessionDTO dto = sessionService.getSessionById(100);

            assertThat(dto.getId()).isEqualTo(100);
            assertThat(dto.getName()).isEqualTo("Day 1");
        }

        @Test
        void getSessionById_notFound() {
            when(sessionRepository.findById(anyInt())).thenReturn(Optional.empty());

            assertThatThrownBy(() -> sessionService.getSessionById(5)).hasMessageContaining("not found");
        }

        @Test
        void updateSessionName_renamesForOwner() {
            Session s = session(100, 1);
            when(sessionRepository.findById(100)).thenReturn(Optional.of(s));
            when(sessionRepository.save(s)).thenReturn(s);

            assertThat(sessionService.updateSessionName(100, "Legs").getName()).isEqualTo("Legs");
        }

        @Test
        void deleteSession_deletesForOwner_andBlocksOthers() {
            when(sessionRepository.findById(100)).thenReturn(Optional.of(session(100, 1)));
            sessionService.deleteSession(100);
            verify(sessionRepository).deleteById(100);

            Session foreign = session(200, 1);
            foreign.setProgramId(77);
            when(sessionRepository.findById(200)).thenReturn(Optional.of(foreign));
            assertThatThrownBy(() -> sessionService.deleteSession(200)).hasMessageContaining("does not belong");
            verify(sessionRepository, never()).deleteById(200);
        }

        @Test
        void getSessionsByProgramId_checksOwnership() {
            when(sessionRepository.findByProgramIdOrderByOrderNumber(PROGRAM_ID)).thenReturn(List.of(session(100, 1)));

            assertThat(sessionService.getSessionsByProgramId(PROGRAM_ID)).hasSize(1);
            assertThatThrownBy(() -> sessionService.getSessionsByProgramId(77)).hasMessageContaining("does not belong");
        }
    }

    @Nested
    class ExerciseInstances {

        @Test
        void addExercise_appendsWithNextOrderNumber() {
            when(sessionRepository.findById(100)).thenReturn(Optional.of(session(100, 1)));
            when(exerciseRepository.existsById(5)).thenReturn(true);
            when(exerciseInstanceRepository.findBySessionIdOrderByOrderNumber(100))
                    .thenReturn(List.of(instance(1, 1, null), instance(2, 2, null)));
            when(exerciseInstanceRepository.save(any(ExerciseInstance.class))).thenAnswer(inv -> inv.getArgument(0));

            ExerciseInstance added = sessionService.addExerciseToSession(100, 5, 4, 8, new BigDecimal("100.5"));

            assertThat(added.getOrderNumber()).isEqualTo(3);
            assertThat(added.getExerciseId()).isEqualTo(5);
            assertThat(added.getLoad()).isEqualByComparingTo("100.5");
        }

        @Test
        void addExercise_rejectsUnknownExercise() {
            when(sessionRepository.findById(100)).thenReturn(Optional.of(session(100, 1)));
            when(exerciseRepository.existsById(5)).thenReturn(false);

            assertThatThrownBy(() -> sessionService.addExerciseToSession(100, 5, 3, 10, null))
                    .hasMessageContaining("does not exist");
            verify(exerciseInstanceRepository, never()).save(any());
        }

        @Test
        void deleteExercise_rejectsInstanceFromAnotherSession() {
            when(sessionRepository.findById(100)).thenReturn(Optional.of(session(100, 1)));
            ExerciseInstance other = instance(9, 1, null);
            other.setSessionId(555);
            when(exerciseInstanceRepository.findById(9)).thenReturn(Optional.of(other));

            assertThatThrownBy(() -> sessionService.deleteExerciseInstance(100, 9))
                    .hasMessageContaining("does not belong to this session");
            verify(exerciseInstanceRepository, never()).deleteInstanceById(any());
        }

        @Test
        void deleteExercise_deletesOwnInstance() {
            when(sessionRepository.findById(100)).thenReturn(Optional.of(session(100, 1)));
            when(exerciseInstanceRepository.findById(9)).thenReturn(Optional.of(instance(9, 1, null)));

            sessionService.deleteExerciseInstance(100, 9);

            verify(exerciseInstanceRepository).deleteInstanceById(eq(9));
        }
    }
}
