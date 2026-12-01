package com.utrain.trainer_app.service;

import com.utrain.trainer_app.dto.ProgramListDTO;
import com.utrain.trainer_app.repository.ClientRepository;
import com.utrain.trainer_app.repository.ProgramRepository;
import com.utrain.trainer_app.repository.SessionRepository;
import com.utrain.trainer_app.util.SecurityUtil;
import main.java.com.utrain.trainer_app.entity.Client;
import main.java.com.utrain.trainer_app.entity.Program;
import main.java.com.utrain.trainer_app.entity.Session;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProgramServiceTest {

    private static final int USER_ID = 7;
    private static final int OTHER_USER_ID = 99;

    @Mock private ProgramRepository programRepository;
    @Mock private SessionRepository sessionRepository;
    @Mock private ClientRepository clientRepository;
    @Mock private SecurityUtil securityUtil;

    @InjectMocks private ProgramService programService;

    @Captor private ArgumentCaptor<List<Session>> sessionsCaptor;

    private static Client client(int id, int userId, Integer activeProgramId) {
        Client c = new Client();
        c.setId(id);
        c.setUserId(userId);
        c.setActiveProgramId(activeProgramId);
        return c;
    }

    private static Program program(int id, int clientId, String name) {
        Program p = new Program();
        p.setId(id);
        p.setClientId(clientId);
        p.setName(name);
        p.setNumberOfSessions(3);
        return p;
    }

    @Nested
    class CreateProgram {

        @BeforeEach
        void authenticated() {
            when(securityUtil.requireAuthenticatedUserId()).thenReturn(USER_ID);
            when(programRepository.save(any(Program.class))).thenAnswer(inv -> {
                Program p = inv.getArgument(0);
                p.setId(42);
                return p;
            });
        }

        @Test
        void generatesOneOrderedSessionPerDay() {
            when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.of(client(1, USER_ID, 5)));

            Program created = programService.createProgram("Push Pull Legs", 3, "Build muscle");

            assertThat(created.getId()).isEqualTo(42);
            assertThat(created.getNumberOfSessions()).isEqualTo(3);
            verify(sessionRepository).saveAll(sessionsCaptor.capture());
            List<Session> sessions = sessionsCaptor.getValue();
            assertThat(sessions).extracting(Session::getName).containsExactly("Day 1", "Day 2", "Day 3");
            assertThat(sessions).extracting(Session::getOrderNumber).containsExactly(1, 2, 3);
            assertThat(sessions).allSatisfy(s -> assertThat(s.getProgramId()).isEqualTo(42));
        }

        @Test
        void createsClientRecordOnFirstProgram_andMakesItActive() {
            when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.empty());
            when(clientRepository.save(any(Client.class))).thenAnswer(inv -> {
                Client c = inv.getArgument(0);
                c.setId(11);
                return c;
            });

            Program created = programService.createProgram("First", 1, null);

            assertThat(created.getClientId()).isEqualTo(11);
            ArgumentCaptor<Client> clientCaptor = ArgumentCaptor.forClass(Client.class);
            // Saved once on creation, once again when the active program is set.
            verify(clientRepository, times(2)).save(clientCaptor.capture());
            assertThat(clientCaptor.getValue().getUserId()).isEqualTo(USER_ID);
            assertThat(clientCaptor.getValue().getActiveProgramId()).isEqualTo(42);
        }

        @Test
        void doesNotReplaceExistingActiveProgram() {
            Client existing = client(1, USER_ID, 5);
            when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.of(existing));

            programService.createProgram("Second", 2, null);

            assertThat(existing.getActiveProgramId()).isEqualTo(5);
            verify(clientRepository, never()).save(any());
        }

        @Test
        void normalizesBlankGoalToNull_andTrimsGoal() {
            when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.of(client(1, USER_ID, 5)));

            assertThat(programService.createProgram("A", 1, "   ").getGoal()).isNull();
            assertThat(programService.createProgram("B", 1, "  Get strong  ").getGoal()).isEqualTo("Get strong");
        }
    }

    @Test
    void createProgram_requiresAuthentication() {
        when(securityUtil.requireAuthenticatedUserId()).thenThrow(new RuntimeException("User must be authenticated"));

        assertThatThrownBy(() -> programService.createProgram("X", 1, null))
                .hasMessageContaining("authenticated");
        verifyNoInteractions(programRepository, sessionRepository);
    }

    @Nested
    class Ownership {

        @Test
        void ownerIsRecognised() {
            when(programRepository.findById(42)).thenReturn(Optional.of(program(42, 1, "P")));
            when(clientRepository.findById(1)).thenReturn(Optional.of(client(1, USER_ID, null)));

            assertThat(programService.isProgramOwnedByUser(42, USER_ID)).isTrue();
        }

        @Test
        void otherUserIsRejected() {
            when(programRepository.findById(42)).thenReturn(Optional.of(program(42, 1, "P")));
            when(clientRepository.findById(1)).thenReturn(Optional.of(client(1, USER_ID, null)));

            assertThat(programService.isProgramOwnedByUser(42, OTHER_USER_ID)).isFalse();
        }

        @Test
        void missingProgramOrClientIsNotOwned() {
            when(programRepository.findById(1)).thenReturn(Optional.empty());
            assertThat(programService.isProgramOwnedByUser(1, USER_ID)).isFalse();

            when(programRepository.findById(2)).thenReturn(Optional.of(program(2, 3, "P")));
            when(clientRepository.findById(3)).thenReturn(Optional.empty());
            assertThat(programService.isProgramOwnedByUser(2, USER_ID)).isFalse();
        }

        @Test
        void deleteProgram_blocksNonOwner() {
            when(securityUtil.requireAuthenticatedUserId()).thenReturn(OTHER_USER_ID);
            when(programRepository.findById(42)).thenReturn(Optional.of(program(42, 1, "P")));
            when(clientRepository.findById(1)).thenReturn(Optional.of(client(1, USER_ID, null)));

            assertThatThrownBy(() -> programService.deleteProgram(42))
                    .hasMessageContaining("does not belong");
            verify(programRepository, never()).deleteById(any());
        }

        @Test
        void deleteProgram_allowsOwner() {
            when(securityUtil.requireAuthenticatedUserId()).thenReturn(USER_ID);
            when(programRepository.findById(42)).thenReturn(Optional.of(program(42, 1, "P")));
            when(clientRepository.findById(1)).thenReturn(Optional.of(client(1, USER_ID, null)));

            programService.deleteProgram(42);

            verify(programRepository).deleteById(42);
        }

        @Test
        void updateProgram_blocksNonOwner() {
            when(securityUtil.requireAuthenticatedUserId()).thenReturn(OTHER_USER_ID);
            when(programRepository.findById(42)).thenReturn(Optional.of(program(42, 1, "P")));
            when(clientRepository.findById(1)).thenReturn(Optional.of(client(1, USER_ID, null)));

            assertThatThrownBy(() -> programService.updateProgram(42, "new goal"))
                    .hasMessageContaining("does not belong");
            verify(programRepository, never()).save(any());
        }

        @Test
        void setActiveProgram_blocksNonOwner() {
            when(securityUtil.requireAuthenticatedUserId()).thenReturn(OTHER_USER_ID);
            when(programRepository.findById(42)).thenReturn(Optional.of(program(42, 1, "P")));
            when(clientRepository.findById(1)).thenReturn(Optional.of(client(1, USER_ID, null)));

            assertThatThrownBy(() -> programService.setActiveProgram(42))
                    .hasMessageContaining("does not belong");
        }
    }

    @Test
    void updateProgram_savesNormalizedGoal() {
        Program p = program(42, 1, "P");
        when(securityUtil.requireAuthenticatedUserId()).thenReturn(USER_ID);
        when(programRepository.findById(42)).thenReturn(Optional.of(p));
        when(clientRepository.findById(1)).thenReturn(Optional.of(client(1, USER_ID, null)));

        programService.updateProgram(42, "  Cut to 80kg ");

        assertThat(p.getGoal()).isEqualTo("Cut to 80kg");
        verify(programRepository).save(p);
    }

    @Test
    void setActiveProgram_updatesClient() {
        Client c = client(1, USER_ID, 5);
        when(securityUtil.requireAuthenticatedUserId()).thenReturn(USER_ID);
        when(programRepository.findById(42)).thenReturn(Optional.of(program(42, 1, "P")));
        when(clientRepository.findById(1)).thenReturn(Optional.of(c));
        when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.of(c));

        programService.setActiveProgram(42);

        assertThat(c.getActiveProgramId()).isEqualTo(42);
        verify(clientRepository).save(c);
    }

    @Nested
    class ListPrograms {

        @Test
        void flagsStoredActiveProgram() {
            when(securityUtil.requireAuthenticatedUserId()).thenReturn(USER_ID);
            when(programRepository.findByUserId(USER_ID))
                    .thenReturn(List.of(program(1, 1, "Newest"), program(2, 1, "Older")));
            when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.of(client(1, USER_ID, 2)));

            List<ProgramListDTO> result = programService.getProgramsForCurrentUser();

            assertThat(result).extracting(ProgramListDTO::getName).containsExactly("Newest", "Older");
            assertThat(result).extracting(ProgramListDTO::getActive).containsExactly(false, true);
        }

        @Test
        void fallsBackToNewestWhenNoActiveProgramStored() {
            when(securityUtil.requireAuthenticatedUserId()).thenReturn(USER_ID);
            when(programRepository.findByUserId(USER_ID))
                    .thenReturn(List.of(program(1, 1, "Newest"), program(2, 1, "Older")));
            when(clientRepository.findByUserId(USER_ID)).thenReturn(Optional.empty());

            assertThat(programService.getProgramsForCurrentUser())
                    .extracting(ProgramListDTO::getActive).containsExactly(true, false);
        }
    }
}
