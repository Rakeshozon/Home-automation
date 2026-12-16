# S.A.R.A. — Cloud Voice Home Automation (ESP32 + Firebase)

**S.A.R.A.** (*Synthetic Autonomous Responsive Architect*) is a zero-laptop, browser-to-ESP32 smart home automation system powered by **Firebase Realtime Database**, native **ESP32 HTTPS REST polling**, an **onboard JavaScript cognitive engine**, **Web Speech voice control**, and a commemorative **Voyager 1 (1 Light-Day) Morse Code optical relay transmitter**.

> Created by **Rakesh H (`Rakeshozon`)** — [Portfolio](https://rakeshozon-portfolio.web.app/)

---

## Table of Contents

1. [System Architecture](#1-system-architecture)
2. [Repository Structure](#2-repository-structure)
3. [Step-by-Step Setup Tutorial](#3-step-by-step-setup-tutorial)
   - [Step 1: Set Up Firebase Realtime Database](#step-1-set-up-firebase-realtime-database)
   - [Step 2: Wire & Flash the ESP32](#step-2-wire--flash-the-esp32)
   - [Step 3: Launch & Configure the Web Console](#step-3-launch--configure-the-web-console)
   - [Step 4: Test Voice, Relays, Music & Voyager Morse Code](#step-4-test-voice-relays-music--voyager-morse-code)
4. [Command & Feature Reference](#4-command--feature-reference)
5. [Engineering Decisions & Timing Analysis](#5-engineering-decisions--timing-analysis)
6. [Troubleshooting Guide](#6-troubleshooting-guide)

---

## 1. System Architecture

S.A.R.A. eliminates any always-on laptop/PC server. Your phone or desktop browser talks directly to Firebase Realtime Database, while the ESP32 polls Firebase over HTTPS every `400 ms`:

```text
+----------------------------------+         HTTPS / WebSockets          +----------------------------------+
|   Browser Web Console (S.A.R.A.) | <---------------------------------> |   Firebase Realtime Database     |
|  - index.html / style.css / app.js|                                    |  - /devices/living_light         |
|  - Web Speech API (Mic + TTS)    |                                     |  - /devices/bedroom_fan          |
|  - Onboard Cognitive Engine      |                                     |  - /logs                         |
|  - Voyager 1 Morse Sequencer     |                                     |  - /conversations                |
+----------------------------------+                                     +----------------------------------+
                                                                                          ^
                                                                                          | HTTPS GET /devices.json
                                                                                          | (every 400 ms)
                                                                         +----------------------------------+
                                                                         |       ESP32 Microcontroller      |
                                                                         |  - Native WiFiClientSecure       |
                                                                         |  - HTTPClient (zero extra libs)  |
                                                                         |  - Relay / LED GPIO Actuators    |
                                                                         +----------------------------------+
```

### Firebase Database Paths

| RTDB Path | Value / Purpose |
| :--- | :--- |
| `/devices/living_light` | `"ON"` or `"OFF"` — controls Living Room Light |
| `/devices/bedroom_fan` | `"ON"` or `"OFF"` — controls Bedroom Fan |
| `/logs` | Timestamped hardware actuation audit trail (`device`, `state`, `triggeredBy`) |
| `/conversations` | Transcript log of user directives, S.A.R.A. replies, and hardware actions |

---

## 2. Repository Structure

| File / Folder | Purpose |
| :--- | :--- |
| `index.html` | Responsive dashboard UI (`S.A.R.A. 2.1v`), PWA metadata, mobile segmented tabs, Voyager 1 beacon HUD, and `⚙️ CONFIG` credentials modal |
| `style.css` | Dark HUD theme, waveform & pulse animations, desktop 3-column grid, and mobile-friendly tab layout |
| `app.js` | Firebase RTDB client (`.info/connected` status), onboard conversational engine, voice selector, Web Speech mic/TTS pipeline, audio deck, Morse sequencer, and PWA installer |
| `manifest.json` & `sw.js` | Installable Progressive Web App (PWA) configuration using relative `./` paths for seamless **GitHub Pages** hosting |
| `icon.svg`, `icon-192.png`, `icon-512.png` | App icons for Android Chrome, iOS Home Screen, and desktop browser tabs |
| `esp32_firebase_node/esp32_firebase_node.ino` | Production **active-low relay** sketch (`GPIO 5` light, `GPIO 4` fan) |
| `esp32_native_rest/esp32_native_rest.ino` | Quick breadboard / **built-in LED test** sketch (`GPIO 2` built-in LED, `GPIO 4` external LED) |

> **Important Note on Credentials:** Personal Wi-Fi credentials, Firebase URLs, and API keys have been stripped from this repository. You will enter your own Firebase credentials once in the web UI (`⚙️ CONFIG`, stored in browser `localStorage`) and in your `.ino` sketch before flashing.

---

## 3. Step-by-Step Setup Tutorial

### Step 1: Set Up Firebase Realtime Database

1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project (or open an existing one).
2. Go to **Build → Realtime Database → Create Database**.
3. Copy your **Database URL** (looks like `https://your-project-id-default-rtdb.firebaseio.com`).
4. Go to **Project Settings (gear icon) → General → Your apps**, register a Web App (or view existing config), and copy your **Web API Key** (`AIzaSy...`).
5. Under **Realtime Database → Rules**:
   - For initial testing on a private setup, allow read/write (and lock down with Firebase Auth before public production use):
     ```json
     {
       "rules": {
         ".read": true,
         ".write": true
       }
     }
     ```
6. Optionally initialize `/devices` in the Data tab so your ESP32 receives valid JSON right away:
   ```json
   {
     "devices": {
       "living_light": "OFF",
       "bedroom_fan": "OFF"
     }
   }
   ```

---

### Step 2: Wire & Flash the ESP32

#### Choose the Right Sketch
- **Using a 2-channel relay module?** Open `esp32_firebase_node/esp32_firebase_node.ino`.
- **Testing without relays (LEDs only)?** Open `esp32_native_rest/esp32_native_rest.ino`.

#### Default GPIO Pin Mapping

| Sketch | Living Light Pin | Bedroom Fan Pin | Logic Polarity |
| :--- | :--- | :--- | :--- |
| `esp32_firebase_node.ino` | **GPIO 5** (`IN1`) | **GPIO 4** (`IN2`) | Active-Low (`LOW` = ON, `HIGH` = OFF) |
| `esp32_native_rest.ino` | **GPIO 2** (Built-in Blue LED) | **GPIO 4** (External LED) | Active-High (`HIGH` = ON, `LOW` = OFF) |

> **Pin Label Note:** The web UI subtitle mentions `Pin 18` / `Pin 19` as example pins. Either wire your relays to **GPIO 5 & GPIO 4** (recommended to match the `.ino` defaults) or update `PIN_LIGHT` and `PIN_FAN` inside the `.ino` file to `18` and `19`.

#### Flash via Arduino IDE
1. Install the **ESP32 by Espressif Systems** board package in Arduino IDE (**Boards Manager**).
   - *No external Firebase Arduino libraries are needed* — both sketches use built-in `WiFi.h`, `WiFiClientSecure.h`, and `HTTPClient.h`.
2. Update lines 5–7 in `esp32_firebase_node.ino` (or lines 16–20 in `esp32_native_rest.ino`):
   ```cpp
   #define WIFI_SSID     "YOUR_WIFI_SSID"
   #define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"
   const char* FIREBASE_URL = "https://YOUR-PROJECT-ID-default-rtdb.firebaseio.com/devices.json";
   ```
3. Select your ESP32 board and COM port, then click **Upload**.
4. Open **Serial Monitor** at **`115200` baud** and verify:
   ```text
   [SARA] Connected! IP: 192.168.x.x
   [SARA-CLOUD] Ready! Listening to Firebase...
   ```

---

### Step 3: Launch Free on GitHub Pages & Install on Mobile (PWA)

> **Why GitHub Pages?** Browsers require **HTTPS** for the Web Speech microphone (`🎤`) and PWA installation. **GitHub Pages gives you free HTTPS automatically** with zero servers to manage.

#### A. Host Your Own Copy on GitHub Pages (2 Minutes)
1. Click **Fork** at the top-right of this GitHub repository (creates your own copy under your GitHub account).
2. In your forked repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait ~30–60 seconds and refresh — GitHub gives you a live HTTPS URL:
   `https://<your-github-username>.github.io/Home-automation-/`

#### B. Save as a Standalone Mobile App
- **Android (Chrome):** Open your GitHub Pages link and tap **`📲 INSTALL`** in the top header (or Chrome menu → **Install app / Add to Home screen**).
- **iPhone / iPad (Safari):** Open your GitHub Pages link, tap **Share** (`↑`), and select **Add to Home Screen**.

#### C. Connect Your Firebase Credentials Once
1. When S.A.R.A. opens, the top status chip shows **`SETUP`** (amber).
2. Tap **`⚙️ CONFIG`** in the top-right header.
3. Paste your **Firebase Web API Key** and **Firebase Realtime Database URL**, then tap **SAVE & CONNECT** *(tap **RESET KEYS** anytime to switch projects)*.
4. The status chip turns green (**`CLOUD`**) and telemetry logs: `Firebase Realtime Database connected!`.

---

### Step 4: Test Voice, Relays, Music & Voyager Morse Code

1. Tap **`ON` / `OFF`** on **Living Room Light** or **Bedroom Air Circulator** — your ESP32 Serial Monitor and physical relay/LED should respond within ~400 ms.
2. Tap **`🎤`** (or type in the console) and say: `"Turn on the light"`, `"Turn off all"`, or `"Tell me a joke"`.
3. Open the **`🛰️ VOYAGER 1`** tab and tap **`V`**, **`G`**, **`R`**, or **`TRANSMIT FULL V-G-R SEQUENCE`** to flash the physical light relay in Morse code synchronized with an 800 Hz tone.

---

## 4. Command & Feature Reference

### Hardware Voice / Text Commands

| Command Examples | Action |
| :--- | :--- |
| `"Turn on the light"`, `"Lamp on"` | Sets `/devices/living_light` → `ON` |
| `"Turn off the light"`, `"Light off"` | Sets `/devices/living_light` → `OFF` |
| `"Turn on the fan"`, `"Fan on"` | Sets `/devices/bedroom_fan` → `ON` |
| `"Turn off the fan"`, `"Stop air"` | Sets `/devices/bedroom_fan` → `OFF` |
| `"Turn off all"`, `"All off"`, `"Goodnight"` | Disengages both light and fan (`OFF`) |
| `"All on"`, `"Party mode"` | Turns both light and fan `ON` |

### Voyager 1 (1 Light-Day) Morse Relay

| Button / Voice Command | Morse Pattern | Timing |
| :--- | :--- | :--- |
| **`V`** (`"Morse V"`, `"Blink V"`) | `• • • —` | 3 dots, 1 dash |
| **`G`** (`"Morse G"`, `"Blink G"`) | `— — •` | 2 dashes, 1 dot |
| **`R`** (`"Morse R"`, `"Blink R"`) | `• — •` | 1 dot, 1 dash, 1 dot |
| **`V-G-R`** (`"Voyager 1"`, `"VGR"`) | `•••—  ——•  •—•` | Full sequence with 750 ms letter spacing |

### Personality Calibration & Voice Selection
- **Dynamic Calibration**: Say `"Set sarcasm to 90%"`, `"Adjust humor to 40%"`, `"Honesty 100%"`, or ask `"What is your sarcasm level?"`.
- **Voice Personas**: Choose between **Samantha**, **Zira**, **TARS Mode**, **British Persona**, or any free local system voice in the **Tuning** panel.

### Music Deck Dialogue
1. Say: `"Hey SARA, play some music"`
2. S.A.R.A. asks: `"What mode?"`
3. Reply `"sad"`, `"focus"`, `"party"`, or **`"any"`** (if you say `"any"`, she deliberately plays the melancholy sad track).
4. Stop anytime with `"Stop music"`. *(Optionally drop custom `audio/sad.wav`, `audio/focus.wav`, `audio/party.wav` files next to `index.html`, or upload a track directly in the UI audio deck.)*

---

## 5. Engineering Decisions & Timing Analysis

1. **Why Native REST Polling Instead of Third-Party ESP32 Firebase Libraries?**
   - Many Arduino Firebase wrapper libraries break across ESP32 core updates or fail with BearSSL/certificate expiry errors (`ssl_client` handshake failures).
   - Polling `/devices.json` with built-in `WiFiClientSecure` (`client.setInsecure()`) + `HTTPClient` compiles cleanly with zero external library dependencies and recovers automatically if Wi-Fi drops briefly.
2. **Why Onboard JavaScript Brain Instead of Cloud LLM API Calls?**
   - External LLM APIs frequently hit rate limits / high-demand 503 errors (`This model is currently experiencing high demand`) and add 2–5 seconds of latency before toggling a light.
   - Moving command parsing and conversational personality directly into `app.js` guarantees **instant hardware actuation** with zero API quota errors.
3. **Why Morse Dots Are `380 ms` and Dashes Are `950 ms`?**
   - Standard 20 WPM Morse (`60 ms` dots) is too fast for a `400 ms` HTTP polling loop—the ESP32 would miss pulses completely.
   - `MORSE_TIMING` in `app.js` uses **`380 ms` dot ON**, **`950 ms` dash ON**, **`320 ms` symbol gap**, and **`750 ms` letter gap**, making every dot and dash reliably visible on physical relays and AC bulbs.

---

## 6. Troubleshooting Guide

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| **`Firebase not configured` in telemetry log** | Empty `defaultFirebaseKey` / `defaultFirebaseUrl` (expected in public repo) | Click **`⚙️ CONFIG`**, enter your Firebase Web API Key and RTDB URL, and click **SAVE & CONNECT**. |
| **ESP32 stays silent / doesn't toggle** | Wrong RTDB URL, missing `/devices.json` suffix, or strict RTDB security rules | Verify `FIREBASE_URL` ends with `/devices.json` and RTDB rules allow `.read`/`.write`. Watch Serial Monitor at `115200` baud for HTTP status `200`. |
| **Relay turns ON when dashboard says OFF (inverted logic)** | Active-high vs active-low relay module mismatch | In `esp32_firebase_node.ino`, swap `#define RELAY_ON LOW` and `#define RELAY_OFF HIGH`. |
| **Wiring doesn't respond on GPIO 18 / 19** | Sketch uses `GPIO 5` & `GPIO 4` (relay) or `GPIO 2` & `GPIO 4` (LED) by default | Wire to `GPIO 5` (light) and `GPIO 4` (fan), or change `PIN_LIGHT` and `PIN_FAN` in the `.ino` file. |
| **ESP32 fails SSL / returns `-1` HTTP code** | Missing `client.setInsecure()` or unstable Wi-Fi signal | Ensure `client.setInsecure()` is present before `http.begin(...)`, and confirm `WiFi.status() == WL_CONNECTED`. |
| **Mic button doesn't work or shows permission error** | Page opened over `file://` or plain `http://` instead of `https://` | Deploy to Firebase Hosting / GitHub Pages (HTTPS) or serve from `http://localhost`, and allow mic permission in browser settings. |
| **No sound / voice on iPhone or Android** | Mobile browser autoplay block or muted TTS | Tap anywhere / tap **`▶ TEST VOICE`** to unlock mobile audio (`unlockMobileAudio()`), and confirm **`AUDIO: ON`** is enabled. |
| **Morse code misses short blinks on bulb** | ESP32 polling interval slower than pulse width | Keep `loop()` polling at `<= 400 ms`, keep `dot >= 380 ms`, and ensure fast Wi-Fi latency to Firebase. |
| **Voice recognition submits too early or hangs** | Mobile Chrome `SpeechRecognition` timing | Speak clearly after the waveform activates; S.A.R.A. auto-submits after `1.1s` of silence or when you tap `🎤` again. |
| **Music mode plays synthesized piano instead of MP3/WAV** | Local `audio/*.wav` files aren't hosted and fallback CDN was blocked/offline | That's expected fallback behavior (`playProceduralSadSynth()`). Add your own `audio/sad.wav`, `audio/focus.wav`, `audio/party.wav` files or load a custom file via the Audio Deck picker. |
