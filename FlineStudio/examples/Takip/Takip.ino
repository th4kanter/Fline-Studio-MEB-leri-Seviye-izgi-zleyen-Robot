#include <QTRSensors.h>

// Dizi soldan sağa. Örnek koyu zeminde beyaz çizgiyi izler.
QTRSensors qtr;
const uint8_t pins[8] = {2, 4, 5, 6, 7, 8, 9, 10};
uint16_t raw[8];
const bool beyaz = true;
float kp = 0.024, ki = 0.000003, kd = 0.12;
int taban = 89, onceki = 0;
long toplam = 0;

void motor(int sol, int sag) {
  digitalWrite(12, sol < 0);
  digitalWrite(13, sag < 0);
  analogWrite(3, constrain(abs(sol), 0, 255));
  analogWrite(11, constrain(abs(sag), 0, 255));
}

void setup() {
  Serial.begin(115200);
  pinMode(12, OUTPUT);
  pinMode(13, OUTPUT);
  pinMode(A0, INPUT_PULLUP);
  qtr.setTypeRC();
  qtr.setSensorPins(pins, 8);
  qtr.setTimeout(3000);
  Serial.println("QTR-8RC hazir");
}

void loop() {
  qtr.read(raw);
  long agirlik = 0, konum = 0;
  bool gordu = false;
  for (int i = 0; i < 8; i++) {
#ifdef FLINE_SIM
    int renk = simScale(i, raw[i]);
#else
    int renk = constrain(map(raw[i], 120, 2600, 0, 1000), 0L, 1000L);
#endif
    int v = beyaz ? 1000 - renk : renk;
    if (v > 200) gordu = true;
    if (v > 50) {
      agirlik += v;
      konum += 1000L * i * v;
    }
  }
#ifdef FLINE_SIM
  kp = simTune("Kp", kp);
  ki = simTune("Ki", ki);
  kd = simTune("Kd", kd);
  taban = simTune("Base", taban);
#endif
  int hata = gordu ? (int)(konum / agirlik) - 3500 : (onceki < 0 ? -3500 : 3500);
  toplam = constrain(toplam + hata, -30000L, 30000L);
  int fark = round(kp * hata + ki * toplam + kd * (hata - onceki));
  if (!gordu || digitalRead(A0) == LOW) motor(0, 0);
  else motor(taban + fark, taban - fark);
#ifdef FLINE_SIM
  simPID(kp, ki, kd, hata, onceki, toplam, taban);
#endif
  onceki = hata;
  delay(2);
}
