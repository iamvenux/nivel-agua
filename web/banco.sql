CREATE DATABASE IF NOT EXISTS nivel_agua
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nivel_agua;

CREATE TABLE IF NOT EXISTS leituras (
  id INT AUTO_INCREMENT PRIMARY KEY,
  distancia DECIMAL(6,2) NOT NULL,
  nivel TINYINT UNSIGNED NOT NULL,
  status ENUM('baixo', 'normal', 'alto') NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_criado_em (criado_em)
);
