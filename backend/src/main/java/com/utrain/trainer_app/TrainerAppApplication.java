package com.utrain.trainer_app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;

@SpringBootApplication
@EntityScan(basePackages = "main.java.com.utrain.trainer_app.entity")
public class TrainerAppApplication {

	public static void main(String[] args) {
		SpringApplication.run(TrainerAppApplication.class, args);
	}

}
