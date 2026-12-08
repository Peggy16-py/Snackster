# Snackster

**An iOS app for in-the-moment logging of eating events (EMA), used to study and predict snacking behavior.**

Snackster was built for a 14-day pilot study in *CS 598: AI Applied to Healthcare / Behavioral Health* (University of Illinois Urbana-Champaign, Spring 2026). Participants used it to log meals and snacks with context (hunger, mood, cravings, location, activity), and the collected data was used to train and compare **personalized vs. pooled** models that predict when and how people eat.

**▶ [Watch the demo video](https://youtu.be/_XO6VggVkZ4)** · **[Project page](https://peggy16-py.github.io/Snackster/)**

> Course project by Emma Chen, Peiyao (Peggy) Yang and Ram Prakash Reddy Motati. This repository is Peggy's continued version of the team's app.

<!-- Screenshots: add images to docs/ and uncomment
<p align="center">
  <img src="docs/home.png" width="180"> <img src="docs/log.png" width="180"> <img src="docs/hunger.png" width="180"> <img src="docs/mood.png" width="180"> <img src="docs/checkin.png" width="180">
</p>
-->

## Highlights

- **Low-burden EMA logging.** A step-by-step flow captures food description, estimated calories, craving/planned toggles, a 1–10 hunger slider, 12 mood states, location and activity.
- **Event-triggered follow-up.** Logging an event schedules a local notification 20 minutes later; tapping it opens a post-meal check-in (hunger after, satisfaction, sleep timing).
- **Offline-first sync.** Every write goes to on-device storage first and is synced to Firestore in the background, with pending writes flushed on reconnect. Participants are identified with Firebase anonymous auth.
- **Real deployment.** Distributed through TestFlight to consented participants; 12 completed the 14-day pilot.
- **Data pipeline.** A Python notebook exports Firestore data, filters participants, derives time-of-day/hunger-change/trigger features, and verifies time zones.

## Results (from the final report)

| Task | Model | Result |
|---|---|---|
| Will the participant eat in the next 3 hours? (pooled) | Logistic Regression / Random Forest / CUIT | 0.895 accuracy, 0.882 AUC |
| Snack vs. meal (personalized) | Logistic Regression | 0.712 F1, 0.810 AUC |

Pooled models were evaluated with leave-one-participant-out cross-validation; personalized models were trained on the two highest-engagement participants.

## Architecture

```
┌──────────────── iOS app (React Native / Expo SDK 54) ────────────────┐
│  Screens: Splash → Onboarding → Tabs (Home · History · Insights ·    │
│           Profile) + modal LogEventFlow / PostMealCheckin            │
│                                                                      │
│  storage/storage.js  ── AsyncStorage (local-first, pending queue)    │
│        │                                                             │
│  services/firebaseService.js ── anonymous auth + Firestore sync      │
│  services/notificationService.js ── 20-min follow-up + daily nudges  │
└───────────────┬──────────────────────────────────────────────────────┘
                │  users/{uid}/profile, users/{uid}/events/{eventId}
                ▼
        Cloud Firestore ──► analysis/snackster_data_cleaning.ipynb
                              (pandas) ──► features ──► scikit-learn models
```

## Tech stack

- **App:** React Native 0.81, Expo SDK 54, React Navigation (stack + bottom tabs), Reanimated, react-native-chart-kit, expo-notifications, expo-haptics
- **Backend:** Firebase Authentication (anonymous), Cloud Firestore
- **Analysis:** Python, pandas, firebase-admin, scikit-learn
- **Distribution:** Apple TestFlight

## My role

I brainstormed the overall app design with my teammates. After that, I was mainly responsible for:

- **Participant management:** recruiting participants by email and managing them during the pilot
- **EMA data cleaning and analysis:** preparing the raw Firestore logs for analysis ([notebook](analysis/snackster_data_cleaning.ipynb))
- **Data visualization:** engagement, eating-time and mood-vs-food-choice figures (Python), presented to the class

## Running locally

```bash
npm install
cp .env.example .env   # fill in your own Firebase web config
npx expo start --ios
```

Without Firebase config the app runs in local-only mode.

For the analysis notebook, set `GOOGLE_APPLICATION_CREDENTIALS` to a Firebase service-account key **stored outside this repo**. Participant data is not included in this repository.

## Roadmap

- [ ] Re-enable HealthKit integration (currently stubbed; manual entry only)
- [ ] Add the modeling code and reproducible evaluation
- [x] Demo video
