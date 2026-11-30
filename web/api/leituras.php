<?php

require __DIR__ . '/../config.php';

$limite = filter_var($_GET['limite'] ?? 50, FILTER_VALIDATE_INT, [
    'options' => ['min_range' => 1, 'max_range' => 500],
]);

if ($limite === false) {
    $limite = 50;
}

try {
    $pdo = conectar();
    $stmt = $pdo->prepare(
        'SELECT id, distancia, nivel, status, criado_em
         FROM leituras
         ORDER BY criado_em DESC, id DESC
         LIMIT :limite'
    );
    $stmt->bindValue(':limite', $limite, PDO::PARAM_INT);
    $stmt->execute();

    $linhas = array_map(function (array $linha): array {
        return [
            'id' => (int) $linha['id'],
            'distancia' => (float) $linha['distancia'],
            'nivel' => (int) $linha['nivel'],
            'status' => $linha['status'],
            'criado_em' => $linha['criado_em'],
        ];
    }, $stmt->fetchAll());

    responder(200, [
        'atual' => $linhas[0] ?? null,
        'historico' => array_reverse($linhas),
    ]);
} catch (PDOException $e) {
    responder(500, ['erro' => 'Erro ao consultar o banco']);
}
