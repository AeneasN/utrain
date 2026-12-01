package com.utrain.trainer_app.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SessionDTO {
    private Integer id;
    private Integer programId;
    private String name;
    private Integer orderNumber;
    private LocalDateTime createdAt;
    private List<ExerciseInfoDTO> exercises;
    
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExerciseInfoDTO {
        private Integer exerciseInstanceId;
        private Integer exerciseId;
        private String exerciseName;
        private String exerciseDescription;
        private Integer orderNumber;
        private Integer sets;
        private Integer reps;
        private BigDecimal load;
    }
}

