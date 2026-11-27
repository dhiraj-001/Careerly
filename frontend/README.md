# Career Tracker Mobile App

A minimal, light-first glassmorphism **React Native (Expo)** mobile app for **Career Tracker**, connected to the Career Tracker MERN backend (`../src/` and `../docs/API.md`).

## Prerequisites

- **Node.js**: v20+ LTS
- **Expo CLI**: Included via `npx expo`
- **Backend**: Running instance of the Career Tracker backend (`npm run dev` in the root repository)
- **Android Studio / Emulator**, **Xcode / iOS Simulator** (macOS), or **Expo Go** on a physical device

## Installation

```bash
cd frontend
npm install
```

## Environment Configuration

Create `frontend/.env` from `.env.example`:

```bash
cp .env.example .env
```

Set `EXPO_PUBLIC_API_BASE_URL` to match your target environment (never place secrets in `EXPO_PUBLIC_*` variables):

| Environment | `EXPO_PUBLIC_API_BASE_URL` |
| --- | --- |
| **Android Emulator** | `http://10.0.2.2:5000/api/v1` |
| **iOS Simulator** | `http://localhost:5000/api/v1` |
| **Physical Device (same Wi-Fi)** | `http://<YOUR_LAN_IP>:5000/api/v1` |
| **Production** | `https://your-api-domain.com/api/v1` |

> **Physical Device Note**: `localhost` on a phone refers to the phone itself, not your development machine. Use your machine's LAN IP and ensure the backend `PORT` (`5000`) is reachable on your local network.

## Running the App

```bash
cd frontend
npm start           # Start Expo dev server (QR code for Expo Go)
npm run android     # Launch on Android emulator
npm run ios         # Launch on iOS simulator (macOS only)
```

### Development Builds & Production

- **Development Build**: `npx expo install expo-dev-client && npx eas build --profile development --platform android`
- **Production Build (EAS)**: `npx eas build --profile production --platform all`

## Authentication & Session Storage

- Uses `expo-secure-store` to store `accessToken` and `refreshToken`.
- Passwords are never stored locally.
- On `401` responses, the Axios client ([src/api/client.js](./src/api/client.js)) automatically calls `POST /auth/refresh` with the stored refresh token, persists the rotated tokens, and retries queued requests. If refresh fails or is revoked, local tokens are cleared and the user is returned to the Sign In screen.

## Running Tests

```bash
cd frontend
npm test
npm run test:watch
```

## Known Limitations

- **Local/Push Notifications**: Reminders are fetched from the backend API and displayed in Today / Upcoming / Overdue / Completed tabs; OS push/local notification scheduling is not enabled in this release.
- **Blur on Android**: `BlurView` is enabled on iOS for glass surfaces (`GlassCard`, `GlassTabBar`, `BottomSheet`), while Android uses a crisp translucent solid fallback (`surfaceGlassFallback`) to keep list scrolling smooth on mid-range devices.
- **Live Device / Simulator Execution**: Automated verification in this workspace runs via Jest + React Native Testing Library; interactive Expo Go / simulator testing requires a local emulator or physical device.

