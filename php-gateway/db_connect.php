<?php
/**
 * Script de conexión a la base de datos MySQL (cPanel)
 * Utilizando PDO para mayor seguridad y flexibilidad.
 */

require_once __DIR__ . '/config/database.php';

try {
    $pdo = getDatabaseConnection();
    
    // Crear tabla de transacciones si no existe
    $pdo->exec("CREATE TABLE IF NOT EXISTS transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        transactionId VARCHAR(100) NOT NULL UNIQUE,
        userId VARCHAR(255) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        method VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL,
        brand VARCHAR(50),
        last4 VARCHAR(4),
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )");

    echo "Conexión exitosa a la base de datos de cPanel y tablas verificadas.";
} catch (\PDOException $e) {
    echo "Error de conexión: " . $e->getMessage();
    throw new \PDOException($e->getMessage(), (int)$e->getCode());
}
?>
