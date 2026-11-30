#include <WiFi.h>
#include <HTTPClient.h>

const char* WIFI_NOME = "NOME_DO_SEU_WIFI";
const char* WIFI_SENHA = "SENHA_DO_SEU_WIFI";

const char* URL_API = "http://IP_DO_COMPUTADOR/nivel_agua/api/receber.php";
const char* CHAVE_API = "troque-esta-chave";

const int PINO_TRIG = 5;
const int PINO_ECHO = 18;

const float VAZIO = 68.26;
const float CHEIO = 49.20;

const int ALERTA_BAIXO = 20;
const int ALERTA_ALTO  = 90;

const unsigned long INTERVALO_ENVIO = 10000;
unsigned long ultimoEnvio = 0;

void conectarWiFi() {
  Serial.print("Conectando ao Wi-Fi");
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_NOME, WIFI_SENHA);

  unsigned long inicio = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - inicio < 20000) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("Conectado! IP da ESP32: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("Nao conectou ao Wi-Fi. Vou tentar de novo depois.");
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(PINO_TRIG, OUTPUT);
  pinMode(PINO_ECHO, INPUT);
  Serial.println("Sistema de nivel de agua iniciado");
  conectarWiFi();
}

float medirDistancia() {
  digitalWrite(PINO_TRIG, LOW);
  delayMicroseconds(5);
  digitalWrite(PINO_TRIG, HIGH);
  delayMicroseconds(20);
  digitalWrite(PINO_TRIG, LOW);

  long duracao = pulseIn(PINO_ECHO, HIGH, 30000);
  if (duracao == 0) return -1;

  return duracao * 0.0343 / 2;
}

void enviarLeitura(float distancia, int nivel) {
  if (WiFi.status() != WL_CONNECTED) {
    conectarWiFi();
    if (WiFi.status() != WL_CONNECTED) return;
  }

  HTTPClient http;
  http.begin(URL_API);
  http.addHeader("Content-Type", "application/x-www-form-urlencoded");

  String dados = "chave=" + String(CHAVE_API) +
                 "&distancia=" + String(distancia, 2) +
                 "&nivel=" + String(nivel);

  int codigo = http.POST(dados);

  Serial.print("Envio para a API -> codigo: ");
  Serial.println(codigo);
  if (codigo > 0) {
    Serial.println(http.getString());
  }

  http.end();
}

void loop() {
  float soma = 0;
  int validas = 0;
  for (int i = 0; i < 5; i++) {
    float d = medirDistancia();
    if (d > 0) {
      soma += d;
      validas++;
    }
    delay(60);
  }

  if (validas == 0) {
    Serial.println("Sem leitura - confira a sonda e os fios");
    delay(1000);
    return;
  }

  float distancia = soma / validas;

  float nivelCalculado = (VAZIO - distancia) / (VAZIO - CHEIO) * 100;
  int nivel = round(constrain(nivelCalculado, 0, 100));

  Serial.print("Distancia: ");
  Serial.print(distancia, 1);
  Serial.print(" cm | Nivel: ");
  Serial.print(nivel);
  Serial.print("%");

  if (nivel < ALERTA_BAIXO) {
    Serial.print("  -> ALERTA: NIVEL BAIXO");
  } else if (nivel > ALERTA_ALTO) {
    Serial.print("  -> ALERTA: NIVEL ALTO");
  }
  Serial.println();

  if (millis() - ultimoEnvio >= INTERVALO_ENVIO || ultimoEnvio == 0) {
    enviarLeitura(distancia, nivel);
    ultimoEnvio = millis();
  }

  delay(1000);
}
