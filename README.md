# Monitoramento de Nível de Água com ESP32

Projeto acadêmico de IoT do curso de **Sistemas para Internet (FATEC São Roque)**.

A ideia é simples: saber quanto tem de água na caixa sem precisar subir para olhar. Um sensor ultrassônico mede a distância até a superfície da água, a ESP32 converte isso em porcentagem e envia pelo Wi-Fi para uma API em PHP. As leituras ficam salvas no MySQL e aparecem num painel web, com alerta de nível baixo ou alto e o histórico das medições.

O foco foi só o **monitoramento**. Não tem bomba nem nenhum acionamento automático.

![Painel web com dados de teste](docs/painel.png)

<sub>Painel web rodando com dados de teste.</sub>

## Apresentação em vídeo

[![Assista à apresentação no YouTube](https://img.youtube.com/vi/DZa5Pt8ftwg/hqdefault.jpg)](https://youtu.be/DZa5Pt8ftwg)

Apresentação gravada explicando o projeto e mostrando ele funcionando: [youtu.be/DZa5Pt8ftwg](https://youtu.be/DZa5Pt8ftwg)

---

## Como funciona

```mermaid
flowchart LR
    A[Sensor JSN-SR04T<br/>mede a distância] --> B[ESP32<br/>calcula o nível em %]
    B -- Wi-Fi, a cada 10 s --> C[API em PHP<br/>valida e classifica]
    C --> D[(MySQL<br/>histórico)]
    C -- a cada 5 s --> E[Painel web]
```

1. O sensor solta um pulso ultrassônico, que bate na água e volta. Pelo tempo do eco, a ESP32 calcula a distância.
2. A ESP32 faz 5 leituras seguidas e usa a média, para o valor não ficar oscilando.
3. A distância vira porcentagem usando a calibração feita no próprio recipiente (vazio e cheio).
4. A cada 10 segundos a leitura é enviada para a API, junto com uma chave de acesso.
5. A API confere os dados, classifica o nível (baixo, normal ou alto) e grava no banco.
6. O painel consulta a API a cada 5 segundos e atualiza tudo sozinho.

---

## Materiais usados

| Componente | Quantidade | Para que serve |
| --- | :---: | --- |
| ESP32-WROOM DevKit V1 | 1 | Lê o sensor, calcula o nível e envia pelo Wi-Fi |
| Sensor ultrassônico JSN-SR04T (à prova d'água) | 1 | Mede a distância até a água |
| Resistor 1 kΩ | 3 | Divisor de tensão no pino Echo (5 V → ~3,3 V) |
| Protoboard | 1 | Montagem sem solda |
| Jumpers macho-fêmea | 8 | Ligações entre sensor, protoboard e ESP32 |
| Cabo USB Micro-USB (de dados) | 1 | Alimentação e gravação do código |
| Balde plástico de 31,5 cm | 1 | Simula a caixa d'água |
| Suporte para a sonda | 1 | Mantém o sensor acima da zona morta |

**Software:** Arduino IDE 2, XAMPP (Apache + MySQL), PHP 8, HTML, CSS e JavaScript.

---

## Ligações

| Sensor JSN-SR04T | ESP32 | Observação |
| --- | --- | --- |
| 5V | VIN | Alimentação vinda do USB |
| GND | GND | Terra em comum |
| Trig | D5 | Ligação direta |
| Echo | D18 | Passa pelo divisor de tensão |

O sensor responde com 5 V, mas os pinos da ESP32 aceitam no máximo 3,3 V. Por isso o Echo passa por um divisor de tensão antes de chegar no D18:

```
Echo ──[1kΩ]──┬── D18
              │
            [1kΩ]
              │
            [1kΩ]
              │
             GND
```

Os dois resistores de baixo somam 2 kΩ, então o sinal chega em 5 V × 2/3 ≈ **3,3 V**.

---

## Montagem física

O JSN-SR04T tem uma **zona morta de uns 25 cm**: abaixo disso ele não consegue medir. Por isso a sonda fica presa num suporte acima do balde, apontada para baixo e centralizada, e a água nunca sobe até ficar perto demais dela.

Na calibração do meu balde, o sensor mediu:

| Situação | Distância medida |
| --- | --- |
| Balde vazio | 68,26 cm |
| Balde cheio (20 cm de água) | 49,20 cm |

A porcentagem é calculada assim:

```
nível = (vazio - distância) / (vazio - cheio) × 100
```

A ESP32 e a protoboard ficam na mesa, longe da água. Só a sonda, que é à prova d'água, fica sobre o balde.

---

## Estrutura do repositório

```
├── firmware/
│   └── nivel_agua_wifi/
│       └── nivel_agua_wifi.ino   código da ESP32
├── web/
│   ├── api/
│   │   ├── receber.php           recebe as leituras da ESP32
│   │   └── leituras.php          devolve a leitura atual e o histórico
│   ├── css/style.css
│   ├── js/painel.js
│   ├── index.html                painel web
│   ├── config.php                conexão com o banco e limites de alerta
│   └── banco.sql                 cria o banco e a tabela
└── docs/
    └── painel.png
```

---

## Como rodar

**1. Banco e API**

1. Instale o XAMPP e ligue o Apache e o MySQL.
2. Copie o conteúdo da pasta `web/` para `C:\xampp\htdocs\nivel_agua\`.
3. No phpMyAdmin, importe o arquivo `banco.sql`.
4. Confira em `config.php` a porta do MySQL (no meu caso, 3307) e troque a `CHAVE_API`.
5. Teste no navegador: `http://localhost/nivel_agua/api/leituras.php` deve retornar `{"atual":null,"historico":[]}`.

**2. ESP32**

1. No Arduino IDE, instale o pacote **esp32 by Espressif Systems** e selecione a placa **DOIT ESP32 DEVKIT V1**.
2. Abra `firmware/nivel_agua_wifi/nivel_agua_wifi.ino` e preencha:
   - nome e senha do Wi-Fi (precisa ser uma rede **2.4 GHz**)
   - o IP do computador que está rodando o XAMPP (`ipconfig` no Windows)
   - a mesma `CHAVE_API` do `config.php`
   - os valores de `VAZIO` e `CHEIO` medidos no seu recipiente
3. Faça o upload e abra o Serial Monitor em **115200**. Cada envio deve mostrar `codigo: 201`.

**3. Painel**

Abra `http://localhost/nivel_agua/` no navegador. Pelo celular, no mesmo Wi-Fi, funciona com o IP do computador no lugar de `localhost`.

---

## Alertas

| Nível | Situação |
| --- | --- |
| Abaixo de 20% | Nível baixo |
| Entre 20% e 90% | Normal |
| Acima de 90% | Nível alto |

Os limites ficam em `config.php` (API) e no início do código da ESP32, caso queira mudar.

---

## Autora

**Livia Ferreira Dias**, Sistemas para Internet, FATEC São Roque, 2026.
