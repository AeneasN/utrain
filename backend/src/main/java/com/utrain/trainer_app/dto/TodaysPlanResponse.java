package com.utrain.trainer_app.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TodaysPlanResponse {
    private boolean hasProgram;
    private SessionDTO session;
    
    public static TodaysPlanResponse noProgram() {
        TodaysPlanResponse response = new TodaysPlanResponse();
        response.setHasProgram(false);
        response.setSession(null);
        return response;
    }
    
    public static TodaysPlanResponse withSession(SessionDTO session) {
        TodaysPlanResponse response = new TodaysPlanResponse();
        response.setHasProgram(true);
        response.setSession(session);
        return response;
    }
}

