package com.utrain.trainer_app.service;

import com.utrain.trainer_app.repository.UserRepository;
import com.utrain.trainer_app.util.JwtUtil;
import main.java.com.utrain.trainer_app.entity.User;
import main.java.com.utrain.trainer_app.entity.UserRole;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private JwtUtil jwtUtil;

    @InjectMocks private UserService userService;

    @Test
    void createUser_hashesPassword_andSetsTrainerFlag() {
        when(userRepository.existsByEmail("coach@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User user = userService.createUser("Coach", "coach@example.com", UserRole.TRAINER, "s3cret!");

        assertThat(user.getRole()).isEqualTo("trainer");
        assertThat(user.getIsTrainer()).isTrue();
        assertThat(user.getPasswordHash()).isNotEqualTo("s3cret!");
        assertThat(new BCryptPasswordEncoder().matches("s3cret!", user.getPasswordHash())).isTrue();
    }

    @Test
    void createUser_clientIsNotTrainer() {
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User user = userService.createUser("Client", "c@example.com", UserRole.CLIENT, "pw");

        assertThat(user.getRole()).isEqualTo("client");
        assertThat(user.getIsTrainer()).isFalse();
    }

    @Test
    void createUser_rejectsDuplicateEmail() {
        when(userRepository.existsByEmail("taken@example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.createUser("X", "taken@example.com", UserRole.CLIENT, "pw"))
                .hasMessageContaining("already exists");
        verify(userRepository, never()).save(any());
    }

    @Test
    void createUser_rejectsBlankPassword() {
        assertThatThrownBy(() -> userService.createUser("X", "x@example.com", UserRole.CLIENT, "  "))
                .hasMessageContaining("Password is required");
    }

    @Test
    void authenticate_succeedsWithCorrectPassword() {
        User stored = new User();
        stored.setEmail("a@example.com");
        stored.setPasswordHash(new BCryptPasswordEncoder().encode("right"));
        when(userRepository.findByEmail("a@example.com")).thenReturn(Optional.of(stored));

        assertThat(userService.authenticateUser("a@example.com", "right")).isSameAs(stored);
    }

    @Test
    void authenticate_failsWithSameMessageForWrongPasswordOrUnknownEmail() {
        User stored = new User();
        stored.setPasswordHash(new BCryptPasswordEncoder().encode("right"));
        when(userRepository.findByEmail("a@example.com")).thenReturn(Optional.of(stored));
        when(userRepository.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

        // Same message for both, so the API doesn't reveal which emails are registered.
        assertThatThrownBy(() -> userService.authenticateUser("a@example.com", "wrong"))
                .hasMessage("Invalid email or password");
        assertThatThrownBy(() -> userService.authenticateUser("nobody@example.com", "right"))
                .hasMessage("Invalid email or password");
    }

    @Test
    void authenticate_failsForUserWithoutPassword() {
        when(userRepository.findByEmail("legacy@example.com")).thenReturn(Optional.of(new User()));

        assertThatThrownBy(() -> userService.authenticateUser("legacy@example.com", "anything"))
                .hasMessage("Invalid email or password");
    }

    @Test
    void finders_delegateToRepository() {
        User u = new User();
        when(userRepository.findById(1)).thenReturn(Optional.of(u));
        when(userRepository.findByEmail("e@example.com")).thenReturn(Optional.of(u));

        assertThat(userService.findById(1)).containsSame(u);
        assertThat(userService.findByEmail("e@example.com")).containsSame(u);
    }
}
