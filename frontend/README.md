# Trainer App - Frontend

React Native + Expo frontend with Tamagui UI, designed to work on web and mobile.

## Tech Stack

- **Expo** - Cross-platform framework
- **React Native** - Mobile framework
- **Tamagui** - UI component library
- **TypeScript** - Type safety

## Getting Started

### Install Dependencies
```bash
npm install
```

### Run on Web
```bash
npm run web
```

### Run on iOS Simulator
```bash
npm run ios
```

### Run on Android Emulator
```bash
npm run android
```

### Development Server
```bash
npm start
```

## Project Structure

```
frontend/
├── src/
│   ├── lib/
│   │   └── api.ts          # API client for backend
│   ├── components/         # Reusable UI components
│   └── types/              # TypeScript type definitions
├── App.tsx                 # Main app component
└── tamagui.config.ts       # Tamagui configuration
```

## Backend Connection

The frontend connects to the Spring Boot backend at `http://localhost:8080/api`.

Make sure the backend is running:
```bash
cd ../backend
./gradlew bootRun
```

## Next Steps

1. Create authentication screens
2. Build program management UI
3. Add exercise selection interface
4. Implement session tracking

