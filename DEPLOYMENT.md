# Accessly — Android APK & Backend Deployment Guide

This guide packages the **Accessly** web app (`index.html` and all linked pages) into a native **Android APK** using **Capacitor**, connected to **Supabase** and your REST API backend.

## 1. Deploy the Database (Supabase)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run [`supabase-schema.sql`](supabase-schema.sql) to create all tables (`profiles`, `feedback_items`, `community_posts`, `community_comments`, `announcements`).
3. Copy your **Project URL** and **Anon Key** from **Project Settings → API**.
4. Configure them in the app:
   ```js
   AccesslyDB.configure('https://YOUR_PROJECT.supabase.co', 'YOUR_ANON_KEY');
   ```

## 2. Deploy the Backend API (Optional REST Layer)
Point `js/api.js` to your deployed backend URL (e.g., Render, Railway, or Vercel):
```js
AccesslyAPI.setBaseUrl('https://your-backend-api.example.com/api');
```

## 3. Build the Android APK with Capacitor
Run these commands from the project root on a machine with Node.js and Android Studio / Android SDK installed:

```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Accessly" "org.accessly.app" --web-dir .
npx cap add android
npx cap sync android
```

### Generate the APK
- **Debug APK (CLI)**:
  ```bash
  cd android
  ./gradlew assembleDebug
  ```
  Output: `android/app/build/outputs/apk/debug/app-debug.apk`
- **Signed Release APK**:
  Open the `android/` folder in **Android Studio**, then select **Build → Generate Signed Bundle / APK…**.
