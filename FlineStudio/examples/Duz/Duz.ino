// Açık çevrim testi. Bu kod çizgi takibi yapmaz.
void setup() {
  pinMode(12, OUTPUT);
  pinMode(13, OUTPUT);
  digitalWrite(12, LOW);
  digitalWrite(13, LOW);
  analogWrite(3, 120);
  analogWrite(11, 120);
}
void loop() {
  if (millis() >= 1000) {
    analogWrite(3, 0);
    analogWrite(11, 0);
  }
  delay(1);
}
