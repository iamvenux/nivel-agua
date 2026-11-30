<?php

require __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(405, ['erro' => 'Use o método POST']);
}

if (!hash_equals(CHAVE_API, (string) ($_POST['chave'] ?? ''))) {
    responder(401, ['erro' => 'Chave inválida']);
}

$distancia = filter_var($_POST['distancia'] ?? null, FILTER_VALIDATE_FLOAT);
$nivel = filter_var($_POST['nivel'] ?? null, FILTER_VALIDATE_INT, [
    'options' => ['min_range' => 0, 'max_range' => 100],
]);

if ($distancia === false || $distancia === null || $distancia <= 0 || $distancia > 600) {
    responder(400, ['erro' => 'Distância inválida']);
}

if ($nivel === false || $nivel === null) {
    responder(400, ['erro' => 'Nível inválido']);
}

if ($nivel < ALERTA_BAIXO) {
    $status = 'baixo';
} elseif ($nivel > ALERTA_ALTO) {
    $status = 'alto';
} else {
    $status = 'normal';
}

try {
    $pdo = conectar();
    $stmt = $pdo->prepare('INSERT INTO leituras (distancia, nivel, status) VALUES (?, ?, ?)');
    $stmt->execute([$distancia, $nivel, $status]);

    responder(201, [
        'ok' => true,
        'id' => (int) $pdo->lastInsertId(),
        'status' => $status,
    ]);
} catch (PDOException $e) {
    responder(500, ['erro' => 'Erro ao salvar no banco']);
}
