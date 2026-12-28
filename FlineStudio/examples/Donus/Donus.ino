void setup() {
  pinMode(12, OUTPUT);
  pinMode(13, OUTPUT);
  analogWrite(3, 145);
  analogWrite(11, 65);
  delay(400);
  analogWrite(3, 0);
  analogWrite(11, 0);
}
void loop() { delay(100); }
