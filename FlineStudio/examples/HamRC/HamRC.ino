// QTR dizisinin dördüncü sensörü. D6 bağlantısını kontrol edin.
const byte kanal = 6;
void setup() { Serial.begin(115200); }
void loop() {
  pinMode(kanal, OUTPUT);
  digitalWrite(kanal, HIGH);
  delayMicroseconds(10);
  pinMode(kanal, INPUT);
  unsigned long t0 = micros();
  while (digitalRead(kanal) && micros() - t0 < 4000) {}
  Serial.println(micros() - t0);
  delay(40);
}
