# <img src="https://newsengine.co/logo.png" alt="News Engine Logo" width="50"/> News Engine

**News Engine** is a multilingual, real-time news aggregator powered by Firebase. It fetches, filters, and displays live news articles from multiple international sources with user personalization through keywords, sources, language, and country preferences.

---

## 🚀 Features

- 🔥 Real-time articles from curated news sources
- 🌐 Multilingual UI with internationalization support
- 🔍 Keyword-based article notification system
- 🌍 Country-specific personalization
- 🌙 Dark/Light theme with customizable UI layouts
- 🔔 Push notifications for keywords and sources
- 📊 Analytics via Google Analytics
- 📧 Contact form and About page
- 🎨 Source-based theming
- 📱 Responsive design for mobile and desktop

---

## 🧠 Architecture Overview

### 🔗 Firebase Real-Time Database Structure

```json
{
  "articles": { ... },
  "sources": { ... },
  "statistics": { ... },
  "users": { ... }
}
```

---

## 🔐 Firebase Rules

```json
{
  "rules": {
    "sources": { ".read": "auth.uid != null" },
    "articles": { ".read": "auth.uid != null" },
    "users": {
      "$uid": {
        ".read": "auth.uid == $uid",
        ".write": "auth.uid == $uid"
      }
    },
    "statistics": {
      ".read": "auth.uid != null",
      ".write": "auth.uid != null"
    }
  }
}
```

---

## 🔧 Firebase Configuration

```ts
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "your-firebase-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.firebaseio.com",
  projectId: "your-firebase-project",
  storageBucket: "your-firebase-project.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:0000000000000000000000",
  measurementId: "G-XXXXXXXXXX"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
```

---

## 🧑‍💻 User Experience Workflow

1. **Onboarding**:
   - Create anonymous user ID
   - Store UID locally for persistent session
   - Ask user to select language and country (default from browser)
   - Assign default sources (priority = 2)
   - Auto-create keyword with country name in user's language

2. **Dashboard**:
   - Display articles from activated sources
   - Sort articles by `dateReceived` in descending order
   - Lazy load on scroll (infinite scrolling)
   - Articles include:
     - Title
     - Thumbnail (with error fallback)
     - Source name/icon (160x90)
     - Date (`datePub` converted to local timezone)

3. **Notifications**:
   - List articles containing any user keywords
   - Show matched keyword before viewing article

4. **Settings**:
   - Change language, theme (light/dark/system)
   - Customize article font size and layout (Pinterest/grid/list)
   - Enable/disable push notifications per source/keyword
   - Arabic text rendered with custom readable font

---

## 🌍 Multilingual Interface

- Supports: English, Español, Français, العربية
- UI strings are localized
- RTL support for Arabic
- Fonts adapted for readability

---

## 🧩 Source Prioritization

- `priority: 2` → Recommended, activated by default
- `priority: 1` → Available, not enabled by default
- `priority: 0` or not present → Not available to users

---

## 📈 Analytics

- Integrated with Google Analytics
- Measurement ID: `G-YYYYYYYYYY`

---

## 📩 Contact & About

- **About Page**: App description, goals, and credits
- **Contact Form**: Sends support emails to `support@newsengine.co`

---

## 🖼 UI/UX Design Notes

- Splash screen uses logo
- Skeleton loaders for article fetch states
- Real-time article updates without manual refresh
- Responsive card layouts:
  - Pinterest-style
  - Simple list without thumbnail
- Source color used in article components

---

## 📂 Example Firebase Data Models

### 🔸 Articles (by source ID)

```json
{
  "20minutos": {
    "-OM-4ZgmCV7...": {
      "title": "...",
      "author": "...",
      "date": "...",
      "datePub": "...",
      "dateReceived": 1742684441415,
      "source": "20minutos",
      "section": "...",
      "text": "...",
      "thumbnail": "...",
      "url": "..."
    }
  }
}
```

### 🔸 Sources

```json
{
  "abc": {
    "id": "abc",
    "name": "ABC",
    "lang": "Español",
    "priority": 2,
    "url": "https://www.abc.es/",
    "icon": "...",
    "color": "#00374E",
    "host": "www.abc.es"
  }
}
```

### 🔸 Users

```json
{
  "uid123": {
    "keywords": {
      "keyword1": {
        "keyword": "Colombia",
        "pushNotification": true
      }
    },
    "sources": {
      "abc": {
        "id": "abc",
        "name": "ABC",
        "priority": 2,
        "pushNotification": true,
        ...
      }
    }
  }
}
```

### 🔸 Statistics

```json
{
  "language": {
    "English": 231,
    "Español": 161,
    ...
  },
  "country": {
    "English": {
      "United States of America": 4,
      "Japan": 1
    },
    ...
  }
}
```