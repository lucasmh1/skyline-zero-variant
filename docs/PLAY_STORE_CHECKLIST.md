# SKYLINE ZERO — Google Play Store First-Launch Checklist

This guide covers every step required to publish **SKYLINE ZERO** as your first app on Google Play.

---

## 1. App Name & Application ID Check
- **App Name (`SKYLINE ZERO`):** Currently **not taken** on Google Play. Note that an upcoming PC/mobile jet-combat game uses *"Skyline: Zero Altitude"* (`skyline.zone`), so if you want zero brand overlap you can optionally subtitle yours (e.g. `Skyline Zero: VTOL Flight`) in Play Console and `android/app/src/main/res/values/strings.xml`.
- **Application ID (`com.skylinezero.game`):** Currently **not taken** on Google Play.
  - **CRITICAL:** Once you upload your first `.aab` to Google Play Console, the `applicationId` in `android/app/build.gradle.kts` is **permanently locked** and can never be changed. If you prefer a personal reverse-domain ID (e.g., `com.yourname.skylinezero`), update `applicationId` before your first upload.

---

## 2. Technical Readiness (Already Configured in `/android`)
- **Target & Compile SDK:** `36` (**Android 16**) — meets Google Play's mandatory Aug 31, 2026 requirement for all new apps.
- **Min SDK:** `26` (Android 8.0+) — covers ~98% of active Android devices with WebGL2 support.
- **Toolchain:** Android Gradle Plugin `8.13.0` + Gradle `8.13` (open in **Android Studio Narwhal** or newer).
- **App Category:** `android:appCategory="game"` (enables Android Game Mode and exempts landscape lock from Android 16 large-screen resizability mandates).
- **Offline Security:** Zero `INTERNET` permission, `usesCleartextTraffic="false"`, explicit `backup_rules.xml` & `data_extraction_rules.xml`, and `WebViewAssetLoader` serving local `assets/www/`.
- **Release Optimization:** R8 code shrinking (`isMinifyEnabled = true`), resource shrinking (`isShrinkResources = true`), and ProGuard keep rules for `SkylineAndroidBridge`.

---

## 3. Build Your Signed Release `.aab` (Android App Bundle)
Google Play requires an **Android App Bundle (`.aab`)** — not an `.apk` — for all new apps.

1. Sync the latest web game bundle into Android assets:
   ```bash
   npm install
   npm run build:android
   ```
2. Open the `/android` folder in **Android Studio** (Narwhal or newer).
3. Go to **Build → Generate Signed App Bundle / APK → Android App Bundle**.
4. Click **Create new...** to create your **Upload Keystore** (`.jks` file).
   - **Back up your `.jks` file and passwords securely** (password manager + encrypted cloud backup). Never commit `.jks` or `keystore.properties` to GitHub (`.gitignore` already excludes them).
5. Select **release** build variant and build `android/app/release/app-release.aab`.
6. Enroll in **Play App Signing** when Play Console prompts you (required for all new apps; Google manages the distribution key and protects you if you ever lose your upload key).

---

## 4. Google Play Console Store Listing Requirements
Prepare these assets before submitting:

| Asset | Exact Play Store Requirement |
| :--- | :--- |
| **App Icon** | `512 × 512 px` PNG (32-bit, max 1 MB, no alpha transparency). You can export from `src/assets/images/skyline_zero_icon_*.jpg`. |
| **Feature Graphic** | `1024 × 500 px` PNG or JPEG (required for Play Store header & promotion). You can crop/resize `src/assets/images/skyline_zero_hero_*.jpg`. |
| **Phone Screenshots** | Minimum **2** (recommend **4–6** landscape `16:9` screenshots: Main Menu, Coastal Flight HUD, Cockpit View, 3D Garage, Tactical Map). |
| **Tablet Screenshots** | Optional but recommended (7-inch & 10-inch landscape) to improve Play Store ranking on tablets. |
| **Short Description** | Max 80 chars. Example: `Pilot futuristic electric VTOL aircraft across a massive 3D coastal city.` |
| **Full Description** | Max 4,000 chars. Highlight offline 3D flight physics, 4 unlockable VTOL aircraft, 5 mission types + Free Flight, dynamic weather, tilt-axis steering, 3D customization garage, and 3-station Aurelia FM radio. |
| **Privacy Policy URL** | Required! Host `docs/PRIVACY_POLICY.md` on GitHub Pages (free) or Google Sites and paste the public HTTPS link in Play Console. |

---

## 5. Play Console Declarations (Exact Answers for SKYLINE ZERO)
- **Data Safety:** Select **No, this app does not collect or share any user data** (verified: zero `INTERNET` permission, zero analytics/ads SDKs, local-only save).
- **Ads:** Select **No, my app does not contain ads**.
- **App Access:** Select **All functionality is available without special access** (no login required).
- **Content Rating (IARC):** Complete the short questionnaire — no violence, no chat, no purchases, no user-generated content → will receive **Everyone (E) / PEGI 3**.
- **Target Audience:** Recommend **13+** (or **9+ / 13+**) unless you want to go through Google Play's stricter *Families Policy* review.
- **Category:** **Games → Simulation** (or **Action**).

---

## 6. First-Time Personal Account Rule: 12 Testers for 14 Days
If you registered a **Personal** Google Play Developer account ($25 one-time fee) after Nov 13, 2023, Google Play requires a mandatory Closed Test before unlocking Production:
1. Upload `app-release.aab` to the **Closed Testing** track first.
2. Add at least **12 testers** (recommend inviting **15–18** friends/family Gmail addresses so you have a buffer if anyone opts out).
3. Share the Play Console **opt-in web link** with them — they must click **Become a tester**, install the game on their Android phone, and keep it installed for **14 consecutive days**.
4. After 14 continuous days, click **Apply for Production** in Play Console, answer the short feedback summary, and publish live to the Play Store!
