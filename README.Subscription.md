# 🌐 News Engine Web App (React)

This is the frontend React application for News Engine. It includes the upgrade-to-premium Stripe flow, as well as standard news reader features.

## 🚀 Features

- ⚙️ React + React Router + Tailwind + Firebase
- 🔎 News browsing, settings, and article pages
- 💳 Stripe-powered Premium checkout
- ✅ Telegram bot integration via URL linking

---

## 📁 Structure Overview

- `/pages/UpgradePage.tsx` – upgrade entry point
- `/pages/UpgradeSuccess.tsx` – success after Stripe
- `/pages/UpgradeCancel.tsx` – cancel page
- `/components/StripeCheckout.tsx` – Stripe checkout integration
- `/App.tsx` – routing and layout

---

## 🔧 Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Add Stripe + Firebase env vars**
   ```
   VITE_STRIPE_PK=pk_test_...
   VITE_FIREBASE_API_KEY=...
   ```

3. **Start dev server**
   ```bash
   npm run dev
   ```

---

## 🔗 URL Flow

- `https://newsengine.co/upgrade?uid=abc&chatId=123` → start checkout
- Stripe redirects to:
  - `/upgrade/success`
  - `/upgrade/cancel`

---

## 🧠 Notes

- Subscription status is stored in `subscriptions/{uid}`
- Telegram chatId is passed via query param
- React does not validate or modify subscription status directly — only shows UI
