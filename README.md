# DoThis

**You screenshot it. We handle it.**

DoThis is an AI-powered mobile action assistant that converts screenshots, photos, and text into actionable items. Snap a picture of a restaurant, a bill, an event flyer, or a product — DoThis extracts the key details and suggests what to do next.

## Features

- **Screenshot Analysis** — Take or upload a photo and AI extracts structured data (dates, prices, locations, names)
- **Text Input** — Paste or type any content for instant analysis
- **Smart Actions** — AI recommends the best action: create a reminder, save a place, track a bill, etc.
- **Ask AI** — Chat with your saved items — "What bills are due this month?" or "Where was that restaurant?"
- **Collections** — Auto-organized categories: Travel, Shopping, Places, Bills, Work, Study, Personal, Recipes
- **Confidence Scoring** — Each suggestion shows how confident the AI is, so you stay in control
- **Dark Theme** — Clean, modern dark UI

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native + Expo SDK 57 |
| Language | TypeScript |
| Navigation | React Navigation (bottom tabs) |
| Auth & Database | Supabase (email/password auth, PostgreSQL, Row Level Security) |
| AI (Text) | NVIDIA Nemotron 3 Ultra via OpenRouter |
| AI (Vision) | Google Gemini 2.5 Flash via OpenRouter |
| Storage (Native) | expo-secure-store |
| Storage (Web) | localStorage |

## Project Structure

```
DoThis/
├── App.tsx                        # Entry point, AuthProvider + navigation
├── app.config.js                  # Expo config with env vars
├── supabase_schema.sql            # Database schema (tables, RLS, triggers)
├── .env.example                   # Environment variable template
├── src/
│   ├── components/
│   │   ├── ActionCard.tsx          # Action card with confirm/dismiss
│   │   └── AnalyzingOverlay.tsx    # Loading overlay during AI analysis
│   ├── constants/
│   │   └── theme.ts               # Dark theme design system
│   ├── context/
│   │   ├── AppContext.tsx          # App state (actions, collections, usage)
│   │   └── AuthContext.tsx         # Auth state (signIn, signUp, signOut)
│   ├── navigation/
│   │   └── AppNavigator.tsx        # Bottom tab navigator
│   ├── screens/
│   │   ├── AddScreen.tsx           # Capture screen (camera, gallery, clipboard, text)
│   │   ├── AskScreen.tsx           # AI chat with saved items context
│   │   ├── AuthScreen.tsx          # Sign in / Sign up
│   │   ├── CollectionsScreen.tsx   # 2-column grid of collections
│   │   ├── HomeScreen.tsx          # Activity feed (pending/completed)
│   │   ├── OnboardingScreen.tsx    # 3-slide walkthrough
│   │   └── ProfileScreen.tsx       # Profile, usage stats, settings
│   ├── services/
│   │   ├── ai.ts                   # AI analysis (dual model: text + vision)
│   │   ├── database.ts             # Supabase CRUD operations
│   │   ├── storage.native.ts       # SecureStore adapter (iOS/Android)
│   │   ├── storage.web.ts          # localStorage adapter (web)
│   │   └── supabase.ts             # Supabase client initialization
│   └── types/
│       └── index.ts                # TypeScript type definitions
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Expo Go app on your phone (for mobile testing)
- Supabase account (free tier works)
- OpenRouter API key

### Installation

1. **Clone the repo**
   ```bash
   git clone https://github.com/TheDeveloperBilal/DoThisApp.git
   cd DoThisApp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and fill in your keys:
   ```
   OPENROUTER_API_KEY=your_openrouter_api_key
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Set up Supabase**
   - Create a new Supabase project
   - Run the SQL from `supabase_schema.sql` in the Supabase SQL Editor
   - In Authentication > Providers > Email, disable "Confirm email" for development

5. **Start the app**
   ```bash
   # Web
   npx expo start --web

   # Mobile (via Expo Go)
   npx expo start --tunnel
   ```
   Scan the QR code with Expo Go on your phone.

## AI Models

DoThis uses a dual-model approach via [OpenRouter](https://openrouter.ai/):

| Use Case | Model | Why |
|----------|-------|-----|
| Text analysis | `nvidia/nemotron-3-ultra-550b-a55b` | Strong reasoning for structured data extraction |
| Image analysis | `google/gemini-2.5-flash` | Vision-capable, fast multimodal processing |
| Ask AI chat | `nvidia/nemotron-3-ultra-550b-a55b` | Context-aware responses about saved items |

## Database Schema

Three main tables with Row Level Security:

- **profiles** — User profile data (display name, avatar, plan, usage)
- **actions** — Saved action items (AI analysis result, status, source image)
- **collections** — User collections for organizing actions

All tables have RLS policies ensuring users can only access their own data.

## App Flow

1. **Auth** — Sign up or sign in with email/password
2. **Onboarding** — 3-slide walkthrough (first-time users)
3. **Capture** — Take a photo, pick from gallery, paste from clipboard, or type text
4. **AI Analysis** — Content is sent to the appropriate AI model
5. **Action Card** — Review the AI's suggestion with extracted details and confidence score
6. **Confirm/Dismiss** — One tap to save the action or dismiss it
7. **Home Feed** — View pending and completed actions
8. **Ask** — Chat with AI about your saved items

## Screens

| Tab | Screen | Description |
|-----|--------|-------------|
| Home | HomeScreen | Activity feed with pending/completed sections |
| Collections | CollectionsScreen | 2-column grid of 8 default categories |
| + (Add) | AddScreen | Core capture screen with 4 input methods |
| Ask | AskScreen | AI chat with saved actions as context |
| Profile | ProfileScreen | Plan info, usage stats, sign out |

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, pull request, and issue guidelines. Please never commit `.env` files or real API keys.

## License

MIT. See [LICENSE](LICENSE) for details.
