package com.utrain.trainer_app.util;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtUtilTest {

    private static final String SECRET = "unit-test-secret-that-is-at-least-32-characters";

    private JwtUtil jwtUtil;

    private static JwtUtil jwtUtil(String secret, long expirationMs) {
        JwtUtil util = new JwtUtil();
        ReflectionTestUtils.setField(util, "secret", secret);
        ReflectionTestUtils.setField(util, "expiration", expirationMs);
        return util;
    }

    @BeforeEach
    void setUp() {
        jwtUtil = jwtUtil(SECRET, 60_000L);
    }

    @Test
    void tokenRoundTripsUserIdAndEmail() {
        String token = jwtUtil.generateToken(7, "lifter@example.com");

        assertThat(jwtUtil.getUserIdFromToken(token)).isEqualTo(7);
        assertThat(jwtUtil.getEmailFromToken(token)).isEqualTo("lifter@example.com");
        assertThat(jwtUtil.validateToken(token, "lifter@example.com")).isTrue();
        assertThat(jwtUtil.isTokenExpired(token)).isFalse();
    }

    @Test
    void tokenIsInvalidForDifferentEmail() {
        String token = jwtUtil.generateToken(7, "lifter@example.com");

        assertThat(jwtUtil.validateToken(token, "someone-else@example.com")).isFalse();
    }

    @Test
    void expiredTokenIsRejected() {
        String token = jwtUtil(SECRET, -1_000L).generateToken(7, "lifter@example.com");

        assertThatThrownBy(() -> jwtUtil.validateToken(token, "lifter@example.com"))
                .isInstanceOf(ExpiredJwtException.class);
    }

    @Test
    void tokenSignedWithAnotherSecretIsRejected() {
        String forged = jwtUtil("a-completely-different-secret-of-32-plus-chars", 60_000L)
                .generateToken(1, "admin@example.com");

        assertThatThrownBy(() -> jwtUtil.getEmailFromToken(forged)).isInstanceOf(SignatureException.class);
    }

    @Test
    void startupFailsWithoutSecret() {
        assertThatThrownBy(() -> jwtUtil("", 60_000L).validateSecret())
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
        assertThatThrownBy(() -> jwtUtil(null, 60_000L).validateSecret())
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void startupFailsWithWeakSecret() {
        assertThatThrownBy(() -> jwtUtil("too-short", 60_000L).validateSecret())
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("at least 32");
    }

    @Test
    void startupSucceedsWithStrongSecret() {
        jwtUtil.validateSecret();
    }
}
