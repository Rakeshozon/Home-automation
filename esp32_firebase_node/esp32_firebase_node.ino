#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>

#define WIFI_SSID     "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"
const char* FIREBASE_URL = "https://YOUR-PROJECT-ID-default-rtdb.firebaseio.com/devices.json";

const int PIN_LIGHT = 5;   // living room light relay (IN1)
const int PIN_FAN   = 4;   // bedroom fan relay (IN2)

// Active-low relay: LOW = relay ON, HIGH = relay OFF
// If your relay clicks on HIGH instead, swap these two values.
#define RELAY_ON  LOW
#define RELAY_OFF HIGH

WiFiClientSecure client;
HTTPClient http;

unsigned long lastCheck = 0;
String lastPayload = "";

void setup() {
  Serial.begin(115200);

  // Configure pins and force both relays OFF immediately
  pinMode(PIN_LIGHT, OUTPUT);
  pinMode(PIN_FAN, OUTPUT);
  digitalWrite(PIN_LIGHT, RELAY_OFF);
  digitalWrite(PIN_FAN, RELAY_OFF);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) { delay(400); Serial.print("."); }
  Serial.println("\n[SARA] Connected! IP: " + WiFi.localIP().toString());

  client.setInsecure();
  Serial.println("[SARA-CLOUD] Ready! Listening to Firebase...");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) return;

  // Poll Firebase every 400ms
  if (millis() - lastCheck >= 400) {
    lastCheck = millis();

    if (http.begin(client, FIREBASE_URL)) {
      int code = http.GET();
      if (code == HTTP_CODE_OK) {
        String payload = http.getString();
        if (payload != lastPayload) {
          lastPayload = payload;
          Serial.println("[SARA-CLOUD] State changed: " + payload);

          digitalWrite(PIN_LIGHT, payload.indexOf("\"living_light\":\"ON\"") >= 0 ? RELAY_ON : RELAY_OFF);
          digitalWrite(PIN_FAN,   payload.indexOf("\"bedroom_fan\":\"ON\"")  >= 0 ? RELAY_ON : RELAY_OFF);
        }
      }
      http.end();
    }
  }
}