package com.utrain.trainer_app.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.DockerClientFactory;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Full-stack test against a real PostgreSQL (same major version as docker-compose).
 * Boots the whole app, runs every Flyway migration, validates the JPA mappings against
 * the resulting schema, and drives the main user journeys through the HTTP API.
 *
 * Locally, skipped when Docker isn't running. In CI (CI env var set) it is never skipped:
 * a missing Docker daemon fails the build instead of silently passing.
 */
@SpringBootTest(properties = "jwt.secret=integration-test-secret-not-used-anywhere-else-0123456789")
@AutoConfigureMockMvc
@Testcontainers
@EnabledIf(value = "dockerAvailableOrRunningInCi",
        disabledReason = "Docker is not running; integration tests always run in CI")
class TrainerAppIntegrationTest {

    static boolean dockerAvailableOrRunningInCi() {
        return System.getenv("CI") != null || DockerClientFactory.instance().isDockerAvailable();
    }

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:14-alpine");

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String register(String role) throws Exception {
        String email = role.toLowerCase() + "-" + UUID.randomUUID() + "@example.com";
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Test %s","email":"%s","role":"%s","password":"Password123!"}
                                """.formatted(role, email, role)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + objectMapper.readTree(body).get("token").asText();
    }

    private JsonNode json(String content) throws Exception {
        return objectMapper.readTree(content);
    }

    @Test
    void clientJourney_createProgram_followTodaysPlan_andCompleteWorkouts() throws Exception {
        String trainer = register("TRAINER");
        String client = register("CLIENT");

        // Trainer bulk-imports exercises; one bad row is reported, the rest import.
        MockMultipartFile csv = new MockMultipartFile("file", "exercises.csv", "text/csv", """
                name,primary_muscle_groups,secondary_muscle_groups,equipment
                Integration Squat,Quads,Glutes|Hamstrings,Barbell
                Integration Curl,Bicep,,
                """.getBytes());
        mockMvc.perform(multipart("/api/exercises/upload").file(csv).header(HttpHeaders.AUTHORIZATION, trainer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.createdCount").value(1))
                .andExpect(jsonPath("$.errors[0]").value("Row 3: Invalid primary muscle group: 'Bicep'"));

        // Clients can't import exercises.
        mockMvc.perform(multipart("/api/exercises/upload").file(csv).header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(status().isForbidden());

        // Native Postgres array query: search by name prefix + secondary muscle group (Glutes = 9).
        JsonNode found = json(mockMvc.perform(get("/api/exercises")
                        .param("search", "integration sq").param("muscleGroupId", "9")
                        .header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        assertThat(found).hasSize(1);
        int squatId = found.get(0).get("id").asInt();

        // A new user has no plan yet.
        mockMvc.perform(get("/api/sessions/todays-plan").header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasProgram").value(false));

        // Creating a 2-day program generates Day 1 and Day 2 and makes it active.
        int programId = json(mockMvc.perform(post("/api/programs")
                        .header(HttpHeaders.AUTHORIZATION, client)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Upper/Lower\",\"numberOfDays\":2,\"goal\":\"Hypertrophy\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("id").asInt();

        JsonNode sessions = json(mockMvc.perform(get("/api/programs/{id}/sessions", programId)
                        .header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        assertThat(sessions).hasSize(2);
        int day1 = sessions.get(0).get("id").asInt();
        int day2 = sessions.get(1).get("id").asInt();

        mockMvc.perform(post("/api/sessions/{id}/exercises", day1)
                        .header(HttpHeaders.AUTHORIZATION, client)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"exerciseId\":%d,\"sets\":4,\"reps\":8,\"load\":100}".formatted(squatId)))
                .andExpect(status().isCreated());

        // Today's plan starts at Day 1 with its exercise...
        mockMvc.perform(get("/api/sessions/todays-plan").header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(jsonPath("$.hasProgram").value(true))
                .andExpect(jsonPath("$.session.id").value(day1))
                .andExpect(jsonPath("$.session.exercises[0].exerciseName").value("Integration Squat"));

        // ...advances after completing it (and completing twice in a day is harmless)...
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/api/sessions/{id}/complete-workout", day1).header(HttpHeaders.AUTHORIZATION, client))
                    .andExpect(status().is2xxSuccessful());
        }
        mockMvc.perform(get("/api/sessions/todays-plan").header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(jsonPath("$.session.id").value(day2));

        // ...and wraps back to Day 1 after the last day.
        mockMvc.perform(post("/api/sessions/{id}/complete-workout", day2).header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(status().is2xxSuccessful());
        mockMvc.perform(get("/api/sessions/todays-plan").header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(jsonPath("$.session.id").value(day1));
    }

    @Test
    void usersCannotTouchEachOthersPrograms() throws Exception {
        String owner = register("CLIENT");
        String intruder = register("CLIENT");

        int programId = json(mockMvc.perform(post("/api/programs")
                        .header(HttpHeaders.AUTHORIZATION, owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Mine\",\"numberOfDays\":1}"))
                .andReturn().getResponse().getContentAsString()).get("id").asInt();

        mockMvc.perform(delete("/api/programs/{id}", programId).header(HttpHeaders.AUTHORIZATION, intruder))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/programs/{id}/sessions", programId).header(HttpHeaders.AUTHORIZATION, intruder))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/programs").header(HttpHeaders.AUTHORIZATION, intruder))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(delete("/api/programs/{id}", programId).header(HttpHeaders.AUTHORIZATION, owner))
                .andExpect(status().isNoContent());
    }

    @Test
    void removingAnExerciseDeletesIt_andClientsWithAProgramCanStillSignIn() throws Exception {
        String trainer = register("TRAINER");
        mockMvc.perform(multipart("/api/exercises/upload")
                        .file(new MockMultipartFile("file", "e.csv", "text/csv", """
                                name,primary_muscle_groups,secondary_muscle_groups,equipment
                                Removal Press,Chest,,Barbell
                                """.getBytes()))
                        .header(HttpHeaders.AUTHORIZATION, trainer))
                .andExpect(status().isOk());

        String email = "removal-" + UUID.randomUUID() + "@example.com";
        String client = "Bearer " + json(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"R\",\"email\":\"%s\",\"role\":\"CLIENT\",\"password\":\"Right123!\"}".formatted(email)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString()).get("token").asText();

        int exerciseId = json(mockMvc.perform(get("/api/exercises").param("search", "removal press")
                        .header(HttpHeaders.AUTHORIZATION, client))
                .andReturn().getResponse().getContentAsString()).get(0).get("id").asInt();
        int programId = json(mockMvc.perform(post("/api/programs")
                        .header(HttpHeaders.AUTHORIZATION, client)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"One day\",\"numberOfDays\":1}"))
                .andReturn().getResponse().getContentAsString()).get("id").asInt();
        int day = json(mockMvc.perform(get("/api/programs/{id}/sessions", programId)
                        .header(HttpHeaders.AUTHORIZATION, client))
                .andReturn().getResponse().getContentAsString()).get(0).get("id").asInt();
        mockMvc.perform(put("/api/programs/{id}/active", programId).header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(status().is2xxSuccessful());
        mockMvc.perform(post("/api/sessions/{id}/exercises", day)
                        .header(HttpHeaders.AUTHORIZATION, client)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"exerciseId\":%d,\"sets\":3,\"reps\":10}".formatted(exerciseId)))
                .andExpect(status().isCreated());

        int instanceId = json(mockMvc.perform(get("/api/sessions/{id}", day).header(HttpHeaders.AUTHORIZATION, client))
                .andReturn().getResponse().getContentAsString()).get("exercises").get(0).get("exerciseInstanceId").asInt();
        mockMvc.perform(delete("/api/sessions/{s}/exercise-instances/{i}", day, instanceId)
                        .header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(status().isNoContent());

        // The instance is really gone, not just reported as deleted.
        mockMvc.perform(get("/api/sessions/{id}", day).header(HttpHeaders.AUTHORIZATION, client))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exercises.length()").value(0));

        // Once a client row exists, the auth response must still be valid, finite JSON.
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"Right123!\"}".formatted(email)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.clientsAsUser").doesNotExist());
    }

    @Test
    void loginWithWrongPasswordIsRejected() throws Exception {
        String email = "login-" + UUID.randomUUID() + "@example.com";
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"L\",\"email\":\"%s\",\"role\":\"CLIENT\",\"password\":\"Right123!\"}".formatted(email)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"Wrong123!\"}".formatted(email)))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"password\":\"Right123!\"}".formatted(email)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }
}
