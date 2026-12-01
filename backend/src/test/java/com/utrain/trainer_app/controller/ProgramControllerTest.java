package com.utrain.trainer_app.controller;

import com.utrain.trainer_app.config.SecurityConfig;
import com.utrain.trainer_app.dto.ProgramListDTO;
import com.utrain.trainer_app.service.ProgramService;
import com.utrain.trainer_app.util.JwtUtil;
import main.java.com.utrain.trainer_app.entity.Program;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Web-layer tests: real Spring Security filter chain + real JwtAuthenticationFilter,
 * with the service and token parsing mocked.
 */
@WebMvcTest(ProgramController.class)
@Import(SecurityConfig.class)
class ProgramControllerTest {

    private static final String VALID = "Bearer valid-token";

    @Autowired private MockMvc mockMvc;

    @MockitoBean private ProgramService programService;
    @MockitoBean private JwtUtil jwtUtil;

    @BeforeEach
    void validTokenMapsToUser7() {
        when(jwtUtil.getEmailFromToken("valid-token")).thenReturn("lifter@example.com");
        when(jwtUtil.getUserIdFromToken("valid-token")).thenReturn(7);
        when(jwtUtil.validateToken("valid-token", "lifter@example.com")).thenReturn(true);
    }

    @Test
    void requestsWithoutTokenAreRejected() throws Exception {
        mockMvc.perform(get("/api/programs")).andExpect(status().isForbidden());
        verifyNoInteractions(programService);
    }

    @Test
    void requestsWithInvalidTokenAreRejected() throws Exception {
        when(jwtUtil.getEmailFromToken("garbage")).thenThrow(new RuntimeException("malformed"));

        mockMvc.perform(get("/api/programs").header(HttpHeaders.AUTHORIZATION, "Bearer garbage"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(programService);
    }

    @Test
    void expiredOrMismatchedTokenIsRejected() throws Exception {
        when(jwtUtil.getEmailFromToken("stale")).thenReturn("lifter@example.com");
        when(jwtUtil.validateToken("stale", "lifter@example.com")).thenReturn(false);

        mockMvc.perform(get("/api/programs").header(HttpHeaders.AUTHORIZATION, "Bearer stale"))
                .andExpect(status().isForbidden());
    }

    @Test
    void listPrograms() throws Exception {
        ProgramListDTO dto = new ProgramListDTO();
        dto.setId(1);
        dto.setName("PPL");
        dto.setActive(true);
        when(programService.getProgramsForCurrentUser()).thenReturn(List.of(dto));

        mockMvc.perform(get("/api/programs").header(HttpHeaders.AUTHORIZATION, VALID))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("PPL"))
                .andExpect(jsonPath("$[0].active").value(true));
    }

    @Test
    void createProgram_returns201() throws Exception {
        Program p = new Program();
        p.setId(42);
        p.setName("PPL");
        p.setNumberOfSessions(3);
        when(programService.createProgram("PPL", 3, null)).thenReturn(p);

        mockMvc.perform(post("/api/programs")
                        .header(HttpHeaders.AUTHORIZATION, VALID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"PPL\",\"numberOfDays\":3}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(42));
    }

    @Test
    void createProgram_validatesBody() throws Exception {
        mockMvc.perform(post("/api/programs")
                        .header(HttpHeaders.AUTHORIZATION, VALID)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"numberOfDays\":0}"))
                .andExpect(status().isBadRequest());
        verify(programService, never()).createProgram(anyString(), any(), any());
    }

    @Test
    void deleteProgram_mapsOwnershipErrorTo403_andMissingTo404() throws Exception {
        doThrow(new RuntimeException("Program with id 1 does not belong to the current user"))
                .when(programService).deleteProgram(1);
        doThrow(new RuntimeException("Program not found")).when(programService).deleteProgram(2);

        mockMvc.perform(delete("/api/programs/1").header(HttpHeaders.AUTHORIZATION, VALID))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/programs/2").header(HttpHeaders.AUTHORIZATION, VALID))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/programs/3").header(HttpHeaders.AUTHORIZATION, VALID))
                .andExpect(status().isNoContent());
    }

    @Test
    void updateProgram_errorMapping() throws Exception {
        doThrow(new RuntimeException("does not belong")).when(programService).updateProgram(1, "g");
        doThrow(new RuntimeException("Program not found")).when(programService).updateProgram(2, "g");
        doThrow(new RuntimeException("boom")).when(programService).updateProgram(3, "g");

        for (int[] c : new int[][]{{1, 403}, {2, 404}, {3, 400}, {4, 204}}) {
            mockMvc.perform(put("/api/programs/" + c[0])
                            .header(HttpHeaders.AUTHORIZATION, VALID)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"goal\":\"g\"}"))
                    .andExpect(status().is(c[1]));
        }
    }

    @Test
    void setActiveProgram_errorMapping() throws Exception {
        doThrow(new RuntimeException("does not belong")).when(programService).setActiveProgram(1);
        doThrow(new RuntimeException("Client record not found for user")).when(programService).setActiveProgram(2);

        mockMvc.perform(put("/api/programs/1/active").header(HttpHeaders.AUTHORIZATION, VALID))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/programs/2/active").header(HttpHeaders.AUTHORIZATION, VALID))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/programs/3/active").header(HttpHeaders.AUTHORIZATION, VALID))
                .andExpect(status().isNoContent());
    }
}
