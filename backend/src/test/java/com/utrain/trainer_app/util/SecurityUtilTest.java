package com.utrain.trainer_app.util;

import com.utrain.trainer_app.repository.UserRepository;
import main.java.com.utrain.trainer_app.entity.User;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SecurityUtilTest {

    @Mock private UserRepository userRepository;

    @InjectMocks private SecurityUtil securityUtil;

    private static void authenticateAs(Object principal) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, List.of()));
    }

    private static User user(boolean trainer) {
        User u = new User();
        u.setIsTrainer(trainer);
        return u;
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void unauthenticated() {
        assertThat(securityUtil.getCurrentUserId()).isNull();
        assertThat(securityUtil.isAuthenticated()).isFalse();
        assertThat(securityUtil.getCurrentUser()).isNull();
        assertThatThrownBy(securityUtil::requireAuthenticatedUserId).hasMessageContaining("authenticated");
        assertThatThrownBy(securityUtil::isTrainer).hasMessageContaining("authenticated");
    }

    @Test
    void nonIntegerPrincipalIsTreatedAsUnauthenticated() {
        authenticateAs("anonymousUser");

        assertThat(securityUtil.getCurrentUserId()).isNull();
    }

    @Test
    void authenticatedUserId() {
        authenticateAs(7);

        assertThat(securityUtil.isAuthenticated()).isTrue();
        assertThat(securityUtil.requireAuthenticatedUserId()).isEqualTo(7);
    }

    @Test
    void requireTrainer_allowsTrainer() {
        authenticateAs(7);
        when(userRepository.findById(7)).thenReturn(Optional.of(user(true)));

        assertThatNoException().isThrownBy(securityUtil::requireTrainer);
    }

    @Test
    void requireTrainer_blocksClient() {
        authenticateAs(7);
        when(userRepository.findById(7)).thenReturn(Optional.of(user(false)));

        assertThatThrownBy(securityUtil::requireTrainer).hasMessageContaining("trainer role");
    }

    @Test
    void nullTrainerFlagCountsAsClient() {
        authenticateAs(7);
        when(userRepository.findById(7)).thenReturn(Optional.of(new User()));

        assertThat(securityUtil.isTrainer()).isFalse();
    }
}
