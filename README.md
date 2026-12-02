# PrajaVoice AI — Telugu Local Leader Feedback Voice Agent

A working web prototype where citizens press **Ring** to connect to a Telugu AI Voice Agent that interviews them about their local leader, records their voice answers, transcribes & summarizes them with **Vertex AI Gemini**, speaks in natural Telugu via **Google Cloud Text-to-Speech** (or optional **ElevenLabs**), and generates structured **Feedback Cards** with expandable **Q & A** sections and inline audio playback.

## Features
- **Caller Profile + AI Verbal Ask**: Pulls name, area, phone, and local leader from the active profile, and also asks verbally during the call.
- **Interactive "Ring" Voice Call**: Realistic ringtone, animated AI voice orb, real-time microphone level meter, hands-free silence detection (auto-advance) + manual "Done Speaking" button.
- **Telugu Voice Interview (4 Questions)**:
  1. Name & Area confirmation
  2. Is your local leader supportive / Do you support them?
  3. Is your local leader's performance good?
  4. Anything else you want to tell about your local leader?
- **Auto-Generated Feedback Cards**:
  - Citizen Name & Profile Details
  - Call Date, Time & Duration
  - Support Status, Performance Rating & Sentiment Badges
  - AI-generated Telugu & English Summary + Key Topics
  - **Q & A Button** revealing every Question, Telugu/English Answer, and playable **Voice Recording**
- **Google Cloud Powered**:
  - Google Cloud Text-to-Speech (`te-IN-Chirp3-HD-*` with Standard fallback)
  - Optional ElevenLabs Telugu voice support in Settings
  - Vertex AI Gemini 2.5 Flash (audio transcription + feedback card synthesis)
  - Cloud Firestore persistence (with local file fallback for offline dev)
  - Hosted on Google Cloud Run

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
npm start
```
