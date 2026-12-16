# <img src="https://newsengine.co/logo.png" alt="News Engine Logo" width="50"/> News Engine Web Application

**News Engine** is a modern, multilingual, real-time news aggregator web application powered by **React 18**, **Vite**, **TypeScript**, **Tailwind CSS**, and **Firebase Realtime Database**. It aggregates, filters, and presents live news articles from international sources with personalized user preferences (keywords, sources, language, country, and layout density), Stripe-powered subscription upgrades, and Telegram bot notification integration.

---

## 🚀 Features

### 📰 News Aggregation & Real-Time Feed
- **Live Article Streaming**: Real-time news feed powered by Firebase Realtime Database without manual refresh.
- **Dedicated Live Page (`/live`)**: View breaking news updates as they arrive.
- **Smart Search & Filtering**: Comprehensive search page (`/search`) supporting source, category, keyword, and country-based filtering.
- **Article Reader (`/article/:sourceId/:articleId`)**: Focused reading view with related article recommendations, source theming, and font size scaling.

### 🌐 Multilingual & RTL Support
- Native multi-language interface supporting **English (`en`)**, **Spanish (`es`)**, **French (`fr`)**, and **Arabic (`ar`)**.
- Full Right-to-Left (**RTL**) layout support with specialized typography for Arabic rendering.
- Language-specific development environment and production build pipelines.

### 🎨 Personalization & Customizable UI
- **Flexible Feed Layouts**: Toggle between standard grid, thumbnail-free list, and compact modes.
- **Theme Support**: Seamless Dark, Light, and System theme switching via `next-themes`.
- **Source Prioritization**: Custom source selection and preference saving.
- **Keyword & Source Notifications**: Manage custom tracking keywords with push notification triggers.

### 💳 Stripe Premium Subscriptions & Telegram Integration
- **Stripe-Powered Checkout**: Seamless upgrade flow via `@stripe/stripe-js` to unlock premium capabilities.
- **Telegram Bot Linking**: Pass Telegram `chatId` and user `uid` via checkout query parameters (`/upgrade?uid=...&chatId=...`) to pair notifications directly with Telegram.
- **Subscription Management**: Dedicated portal and status tracking backed by Firebase Realtime Database.

---

## 🛠 Tech Stack

- **Framework & Runtime**: [React 18](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vitejs.dev/)
- **Routing**: [React Router DOM v6](https://reactrouter.com/)
- **State Management & Data Fetching**: [Redux Toolkit](https://redux-toolkit.js.org/), [TanStack React Query v5](https://tanstack.com/query/latest)
- **Styling & UI Components**: [Tailwind CSS](https://tailwindcss.com/), [Radix UI Primitives](https://www.radix-ui.com/), [Lucide React](https://lucide.dev/), `next-themes`, `clsx`, `tailwind-merge`
- **Backend Services**: [Firebase Realtime Database](https://firebase.google.com/docs/database), [Firebase Analytics](https://firebase.google.com/docs/analytics), [Firebase Auth](https://firebase.google.com/docs/auth)
- **Payment Processing**: [Stripe JS](https://stripe.com/docs/js)
- **SEO & Meta**: `react-helmet-async`

---

## 📁 Project Directory Structure

```text
News Engine Hub/
├── public/                     # Static public assets (logos, placeholders, favicons)
├── src/
│   ├── components/             # UI Components & Layouts
│   │   ├── ui/                 # Accessible Radix UI components (dialogs, drop-downs, tabs, etc.)
│   │   ├── ArticleReader.tsx   # Detailed article viewer component
│   │   ├── ContactForm.tsx     # User inquiry & support contact form
│   │   ├── Layout.tsx          # Main application navigation wrapper & header/footer
│   │   ├── NewsCard.tsx        # Standard article display card
│   │   ├── RealtimeCard.tsx    # Live feed article card
│   │   └── UserMenu.tsx        # User profile, theme, and authentication drawer
│   ├── constants/              # System constants (countries, languages, defaults)
│   ├── contexts/               # React Context Providers (AuthContext, RefreshContext)
│   ├── hooks/                  # Custom React hooks
│   ├── i18n/                   # Internationalization localization dictionaries & loaders
│   ├── lib/                    # Helper functions, Firebase initialization, utility routines
│   ├── pages/                  # Page Views
│   │   ├── Index.tsx           # Home Dashboard news feed
│   │   ├── ArticlePage.tsx     # Full article reader view
│   │   ├── RealtimePage.tsx    # Live breaking news stream (`/live`)
│   │   ├── SearchPage.tsx      # Advanced article search & filtering
│   │   ├── NotificationPage.tsx# User keyword match notifications
│   │   ├── SubscriptionPage.tsx# Subscription overview & status
│   │   ├── UpgradePage.tsx     # Stripe checkout initiation page
│   │   ├── UpgradeSuccess.tsx  # Post-checkout payment success landing
│   │   ├── UpgradeCancel.tsx   # Post-checkout cancellation landing
│   │   ├── SettingsPage.tsx    # Preferences, layout, theme, and source management
│   │   ├── AboutPage.tsx       # Platform information & credits
│   │   ├── ContactPage.tsx     # Support contact page
│   │   └── PrivacyPage.tsx     # Privacy policy
│   ├── types/                  # TypeScript interface and type declarations
│   ├── App.tsx                 # Core application routes, SEO setup, and provider wrappers
│   ├── main.tsx                # Application root mounting entry point
│   └── store.ts                # Redux Toolkit store setup
├── .env.example                # Environment variable template (copy to .env)
├── package.json                # Project dependencies and npm scripts
├── tailwind.config.ts          # Tailwind CSS design system configuration
└── vite.config.ts              # Vite build setup & path alias aliases
```

---

## 💳 Premium Subscription & Telegram Integration Flow

The application features an end-to-end premium subscription workflow integrating **Stripe** and **Telegram**:

```mermaid
graph TD
    A[User / Telegram Bot] -->|Pass uid & chatId via URL| B[UpgradePage /upgrade]
    B -->|Initiate Stripe Session| C[Stripe Checkout]
    C -->|Success| D[UpgradeSuccess /upgrade/success]
    C -->|Cancel| E[UpgradeCancel /upgrade/cancel]
    D -->|Webhook updates DB| F[(Firebase Realtime DB: subscriptions/uid)]
```

### URL Checkout Parameters
Users or Telegram Bot links direct to the checkout flow using structured query parameters:
```text
https://newsengine.co/upgrade?uid={user_id}&chatId={telegram_chat_id}
```

### Flow Lifecycle
1. **Initiation (`/pages/UpgradePage.tsx`)**: Accepts the user's `uid` and optional Telegram `chatId`, rendering the subscription tier options and initializing the Stripe checkout session.
2. **Stripe Processing (`/components/StripeCheckout.tsx`)**: Securely redirects the user to Stripe Checkout via `@stripe/stripe-js`.
3. **Completion Routes**:
   - **`/upgrade/success`**: Displayed upon successful payment processing.
   - **`/upgrade/cancel`**: Displayed if the user cancels or exits checkout.
4. **Database Subscription Sync**: Premium entitlement and Telegram `chatId` bindings are updated under `subscriptions/{uid}` in the Firebase Realtime Database.

---

## 🧠 Firebase Architecture

### 🔗 Real-Time Database Structure

```json
{
  "articles": {
    "source_id": {
      "article_id": {
        "title": "Article Headline",
        "author": "Author Name",
        "date": "2026-08-05",
        "datePub": "2026-08-05T10:00:00Z",
        "dateReceived": 1742684441415,
        "source": "source_id",
        "section": "World News",
        "text": "Full article contents...",
        "thumbnail": "https://example.com/image.jpg",
        "url": "https://example.com/article"
      }
    }
  },
  "sources": {
    "source_id": {
      "id": "source_id",
      "name": "News Source Name",
      "lang": "English",
      "priority": 2,
      "url": "https://example.com",
      "icon": "https://example.com/icon.png",
      "color": "#00374E",
      "host": "example.com"
    }
  },
  "users": {
    "$uid": {
      "keywords": {
        "keyword_id": {
          "keyword": "Technology",
          "pushNotification": true
        }
      },
      "sources": {
        "source_id": {
          "id": "source_id",
          "pushNotification": true
        }
      }
    }
  },
  "subscriptions": {
    "$uid": {
      "status": "active",
      "plan": "premium",
      "chatId": "123456789",
      "createdAt": 1742684441415
    }
  },
  "statistics": {
    "language": { "English": 231, "Español": 161 },
    "country": { "United States of America": 45 }
  }
}
```

---

## 🧩 Source Prioritization Logic

- **`priority: 2`** → High priority / recommended source. Activated by default for new users.
- **`priority: 1`** → Available secondary source. Can be enabled by users in Settings.
- **`priority: 0`** (or omitted) → Inactive or disabled source.

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env` (and to `.env.test` for test mode) and fill in your own values:

```env
# Application Base URL
VITE_APP_URL=https://newsengine.co
VITE_BACKEND_URL=https://api.newsengine.co

# Firebase App Configuration
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=auth.newsengine.co
VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your-firebase-project
VITE_FIREBASE_STORAGE_BUCKET=your-firebase-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=000000000000
VITE_FIREBASE_APP_ID=1:000000000000:web:0000000000000000000000

# Firebase Analytics Configuration (optional)
VITE_FIREBASE_ANALYTICS_API_KEY=AIzaSyYYYYYYYYYYYYYYYYYYYYYYYYYYYY
VITE_FIREBASE_ANALYTICS_AUTH_DOMAIN=your-analytics-project.firebaseapp.com
VITE_FIREBASE_ANALYTICS_PROJECT_ID=your-analytics-project
VITE_FIREBASE_ANALYTICS_STORAGE_BUCKET=your-analytics-project.firebasestorage.app
VITE_FIREBASE_ANALYTICS_MESSAGING_SENDER_ID=111111111111
VITE_FIREBASE_ANALYTICS_APP_ID=1:111111111111:web:1111111111111111111111
VITE_FIREBASE_ANALYTICS_MEASUREMENT_ID=G-XXXXXXXXXX

# Stripe Payment Gateway (publishable key only – never put a secret key here)
VITE_STRIPE_PUBLIC_KEY=pk_test_...
VITE_STRIPE_PORTAL_URL=https://billing.stripe.com/p/login/...

# Ads & Analytics Pixels (optional)
VITE_AD_URL=https://ads.example/zone
# Random string used to sign ad-free access tokens (e.g. `openssl rand -hex 32`)
VITE_AD_HMAC_KEY=change_me
VITE_MONETAG_ZONE_ID=00000000
VITE_MONETAG_SRC=https://ads.example/vignette.min.js
VITE_X_PIXEL_ID=xxxxx

# Regional Settings
VITE_LANG=en
VITE_DIR=ltr
```

`.env` files are git-ignored – never commit real values.

---

## ⚙️ Local Development & Build Scripts

### 1. Prerequisites
- **Node.js**: `v18.x` or higher
- **npm**: `v9.x` or higher

### 2. Installation
```bash
npm install
```

### 3. Development Commands
Launch local development server using Vite:

```bash
# Standard development server (default language: English)
npm run dev

# Launch with specific language context
npm run dev:fr   # French
npm run dev:es   # Spanish
npm run dev:ar   # Arabic (RTL)
```

### 4. Build Commands
Compile and bundle production output:

```bash
# Standard single build
npm run build

# Build target localized bundles into dist/<lang>
npm run build:en   # English bundle (dist/en)
npm run build:fr   # French bundle (dist/fr)
npm run build:es   # Spanish bundle (dist/es)
npm run build:ar   # Arabic bundle (dist/ar)

# Build all localized production targets sequentially
npm run build:all
```

### 5. Linting & Preview
```bash
# Execute ESLint checks across the codebase
npm run lint

# Preview production build locally
npm run preview
```

---

## 📈 Analytics & Support

- **Google Analytics**: Configured via `VITE_FIREBASE_ANALYTICS_MEASUREMENT_ID` (e.g. `G-XXXXXXXXXX`).
- **Support Contact**: `support@newsengine.co`
- **Official Website**: [https://newsengine.co](https://newsengine.co)