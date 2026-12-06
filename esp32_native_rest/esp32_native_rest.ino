/*
 * =====================================================================================
 *        S.A.R.A. Native ESP32 Client (ZERO THIRD-PARTY LIBRARIES REQUIRED)
 *        100% Immune to SSL Errors & Token Issues - Uses Native ESP32 HTTPClient
 * =====================================================================================
 * 
 * Works out-of-the-box with standard ESP32 board package!
 * =====================================================================================
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>

// Wi-Fi Credentials
#define WIFI_SSID     "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

// Your Realtime Database URL
const char* FIREBASE_URL = "https://YOUR-PROJECT-ID-default-rtdb.firebaseio.com/devices.json";

// Output Pins
const int PIN_LIGHT = 2;  // Built-in Blue LED (Living Room Light)
const int PIN_FAN   = 4;  // External LED on GPIO 4 (Bedroom Fan)

#define ACTIVE_LEVEL HIGH
#define IDLE_LEVEL   LOW

WiFiClientSecure client;
HTTPClient http;

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n--- S.A.R.A. NATIVE ESP32 CLIENT BOOTING ---");

  pinMode(PIN_LIGHT, OUTPUT);
  pinMode(PIN_FAN, OUTPUT);
  digitalWrite(PIN_LIGHT, IDLE_LEVEL);
  digitalWrite(PIN_FAN, IDLE_LEVEL);

  // Connect to Wi-Fi
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[SARA] Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(400);
    Serial.print(".");
  }
  Serial.println("\n[SARA] Connected! IP: " + WiFi.localIP().toString());

  // Disable strict SSL verification so certificate dates/SSL errors NEVER block you
  client.setInsecure();
  Serial.println("[SARA-CLOUD] Native Cloud Poller Active! Listening to Firebase...");
}

unsigned long lastCheck = 0;
String lastPayload = "";

void loop() {
  if (WiFi.status() != WL_CONNECTED) return;

  // Poll Firebase every 400ms for instantaneous reaction
  if (millis() - lastCheck >= 400) {
    lastCheck = millis();

    if (http.begin(client, FIREBASE_URL)) {
      int httpCode = http.GET();
      if (httpCode == HTTP_CODE_OK) {
        String payload = http.getString();
        
        // Only update and print if state actually changed
        if (payload != lastPayload) {
          lastPayload = payload;
          Serial.println("[SARA-CLOUD] Firebase State: " + payload);

          // Living Light check
          if (payload.indexOf("\"living_light\":\"ON\"") >= 0) {
            digitalWrite(PIN_LIGHT, ACTIVE_LEVEL);
            Serial.println("[SARA-NODE] Living Light -> ON");
          } else if (payload.indexOf("\"living_light\":\"OFF\"") >= 0) {
            digitalWrite(PIN_LIGHT, IDLE_LEVEL);
            Serial.println("[SARA-NODE] Living Light -> OFF");
          }

          // Bedroom Fan check
          if (payload.indexOf("\"bedroom_fan\":\"ON\"") >= 0) {
            digitalWrite(PIN_FAN, ACTIVE_LEVEL);
            Serial.println("[SARA-NODE] Bedroom Fan -> ON");
          } else if (payload.indexOf("\"bedroom_fan\":\"OFF\"") >= 0) {
            digitalWrite(PIN_FAN, IDLE_LEVEL);
            Serial.println("[SARA-NODE] Bedroom Fan -> OFF");
          }
        }
      }
      http.end();
    }
  }
}
