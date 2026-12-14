# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

The design targets the iOS and Android phone apps, and each follows its own platform's conventions. Expo's web build (`npm run web`) is for development and testing and is not a design target.

## Users

The primary users are clients training on their own. They set up their own programs and follow them day to day: "what am I doing today?" They use the app on their phone, often in the gym between sets.

The secondary users are trainers. Today a trainer's main job is curating the shared exercise library (creating exercises and importing them from CSV). A trainer is not set up to manage clients' programs.

## Product Purpose

The app lets a person plan a training program and follow it without thinking about what comes next. A program is split into numbered sessions, and the app rotates through them to produce "Today's plan" from the active program. Success means a client opens the app, sees today's session, and trains.

## Positioning

Undecided. The product has not yet been positioned against other training apps, so no claim of difference should be invented.

## Operating Context

- Used in the gym, one-handed, between sets, and away from a desk.
- Onboarding (clients only, and it can be skipped) collects experience level (Novice 0–1 years, Intermediate 1–2, Experienced 2+), goals (Build Size, Get Defined, Increase Health), the kinds of exercise the person does, and target muscle groups.
- A portfolio piece today, intended to become a real product. Treat quality and edge cases as if it had real users.

## Capabilities and Constraints

- **Built:** sign-up and sign-in with JWT, with Client and Trainer roles. Client onboarding. Programs with a name, an optional goal and N sessions, one of them active. Sessions holding exercises. Today's plan. An exercise library with search, primary and secondary muscle groups, difficulty, equipment and movement pattern. A profile, sign-out, and a daily workout summary job (an AWS Lambda).
- **Navigation:** a bottom dock with Home, Programs, Nutrition, Social and Settings, plus Profile and Sign out in the top bar.
- **Placeholders:** Nutrition and Social are tabs with nothing in them yet. Their scope is undecided.
- **Stack:** Expo 54, React Native 0.81, React 19 and Tamagui 1.138 on the frontend; Spring Boot and PostgreSQL on the backend. The app is set to light mode only (`userInterfaceStyle: light`).
- **Terminology:** program, session (one day's workout within a program), exercise, muscle group, Today's plan.

## Brand Commitments

The working name is "UTrain" (repo `utrain`, package `com.utrain`). The app's display name is still the Expo default, "frontend". No voice, logo or identity has been confirmed.

## Evidence on Hand

- `backend/example-exercises.csv`: a sample exercise library.
- `backend/src/main/resources/sql/sample_data.sql` and `lambdas/workout_summary/sample_data.json`: sample data for development, not real users.
- Tab icons: `frontend/src/assets/icons/` (Home, Programs, Options, Social, Tools).
- No real users, testimonials, metrics or press exist. Do not fabricate any.

## Product Principles

1. Today first: the next workout is always one tap away.
2. Built for the gym floor: readable at a glance, usable one-handed and mid-set.
3. Self-directed: the client owns their program, and the app guides without gatekeeping.
4. Honest scope: placeholder features stay clearly unfinished rather than faked.
