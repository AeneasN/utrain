package com.utrain.trainer_app.controller;

import com.utrain.trainer_app.config.SecurityConfig;
import com.utrain.trainer_app.service.UserService;
import com.utrain.trainer_app.util.JwtUtil;
import main.java.com.utrain.trainer_app.entity.User;
import main.java.com.utrain.trainer_app.entity.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import(SecurityConfig.class)
class AuthControllerTest {

    @Autowired private MockMvc mockMvc;

    @MockitoBean private UserService userService;
    @MockitoBean private JwtUtil jwtUtil;

    private static User user() {
        User u = new User();
        u.setId(7);
        u.setEmail("lifter@example.com");
        u.setName("Lifter");
        return u;
    }

    @Test
    void register_returns201WithToken_andNeedsNoAuth() throws Exception {
        when(userService.createUser("Lifter", "lifter@example.com", UserRole.CLIENT, "pw123456"))
                .thenReturn(user());
        when(jwtUtil.generateToken(7, "lifter@example.com")).thenReturn("jwt-token");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Lifter","email":"lifter@example.com","role":"CLIENT","password":"pw123456"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.email").value("lifter@example.com"))
                // The password hash must never be serialised back to the client.
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    void register_duplicateEmailReturns400() throws Exception {
        when(userService.createUser(any(), any(), any(), any()))
                .thenThrow(new RuntimeException("User with email already exists"));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Lifter","email":"lifter@example.com","role":"CLIENT","password":"pw123456"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void register_invalidBodyIsRejectedBeforeReachingService() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"","email":"not-an-email","role":"CLIENT","password":""}
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(userService);
    }

    @Test
    void login_success() throws Exception {
        when(userService.authenticateUser("lifter@example.com", "pw")).thenReturn(user());
        when(jwtUtil.generateToken(7, "lifter@example.com")).thenReturn("jwt-token");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"lifter@example.com\",\"password\":\"pw\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-token"));
    }

    @Test
    void login_badCredentialsReturn401() throws Exception {
        when(userService.authenticateUser(any(), any())).thenThrow(new RuntimeException("Invalid email or password"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"lifter@example.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());
    }
}
