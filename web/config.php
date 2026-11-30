<?php

const DB_HOST = '127.0.0.1';
const DB_PORTA = 3307;
const DB_NOME = 'nivel_agua';
const DB_USUARIO = 'root';
const DB_SENHA = '';

const CHAVE_API = 'troque-esta-chave';

const ALERTA_BAIXO = 20;
const ALERTA_ALTO = 90;

function conectar(): PDO
{
    return new PDO(
        'mysql:host=' . DB_HOST . ';port=' . DB_PORTA . ';dbname=' . DB_NOME . ';charset=utf8mb4',
        DB_USUARIO,
        DB_SENHA,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
}

function responder(int $codigo, array $dados): void
{
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($dados, JSON_UNESCAPED_UNICODE);
    exit;
}
