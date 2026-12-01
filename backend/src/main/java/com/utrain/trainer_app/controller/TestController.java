package com.utrain.trainer_app.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class TestController {
    
    @GetMapping("/")
    public String home() {
        return "Welcome to Trainer App! 🏋️‍♂️";
    }
    
    @GetMapping("/test")
    public String test() {
        return "Trainer App is working! Database connection successful.";
    }
}
