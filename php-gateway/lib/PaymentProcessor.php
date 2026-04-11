<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/CardValidator.php';

class PaymentProcessor
{
    public static function processCard(array $data, string $userId): array
    {
        $cardNumber = preg_replace('/\D/', '', $data['cardNumber'] ?? '');
        $expiry     = $data['expiry'] ?? '';
        $cvv        = $data['cvv'] ?? '';
        $amount     = (float) ($data['amount'] ?? 0);

        // Validate card
        $errors = CardValidator::validate($cardNumber, $expiry, $cvv);
        if (!empty($errors)) {
            return ['success' => false, 'error' => implode(', ', $errors)];
        }

        $transactionId = 'TXN_' . strtoupper(bin2hex(random_bytes(8)));

        // Simulate approval/decline based on test card numbers
        $status = match ($cardNumber) {
            DECLINED_CARD => 'declined',
            default       => 'approved',
        };

        $brand = CardValidator::brand($cardNumber);
        $last4 = substr($cardNumber, -4);

        $result = [
            'transactionId' => $transactionId,
            'status'        => $status,
            'amount'        => $amount,
            'currency'      => 'USD',
            'method'        => 'card',
            'brand'         => $brand,
            'last4'         => $last4,
            'timestamp'     => date('c'),
            'userId'        => $userId,
        ];

        // Store in Database
        try {
            $pdo = getDatabaseConnection();
            $stmt = $pdo->prepare("INSERT INTO transactions (transactionId, userId, amount, method, status, brand, last4) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$transactionId, $userId, $amount, 'card', $status, $brand, $last4]);
        } catch (Exception $e) {
            // Log error but proceed if needed (or fail)
        }

        if ($status === 'declined') {
            return ['success' => false, 'error' => 'Tarjeta rechazada', 'data' => $result];
        }

        return ['success' => true, 'data' => $result];
    }

    public static function processPayPal(array $data, string $userId): array
    {
        $transactionId = 'PP_' . strtoupper(bin2hex(random_bytes(8)));
        $amount = (float) ($data['amount'] ?? 0);
        
        $result = [
            'transactionId' => $transactionId,
            'status'        => 'approved',
            'amount'        => $amount,
            'currency'      => 'USD',
            'method'        => 'paypal',
            'timestamp'     => date('c'),
            'userId'        => $userId,
        ];

        // Store in Database
        try {
            $pdo = getDatabaseConnection();
            $stmt = $pdo->prepare("INSERT INTO transactions (transactionId, userId, amount, method, status) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$transactionId, $userId, $amount, 'paypal', 'approved']);
        } catch (Exception $e) {
        }

        return ['success' => true, 'data' => $result];
    }

    public static function verify(string $transactionId): array
    {
        try {
            $pdo = getDatabaseConnection();
            $stmt = $pdo->prepare("SELECT * FROM transactions WHERE transactionId = ?");
            $stmt->execute([$transactionId]);
            $txn = $stmt->fetch();

            if (!$txn) {
                return ['success' => false, 'error' => 'Transacción no encontrada'];
            }
            return ['success' => true, 'data' => $txn];
        } catch (Exception $e) {
            return ['success' => false, 'error' => 'Error de base de datos'];
        }
    }

    public static function getStatus(string $transactionId): array
    {
        return self::verify($transactionId);
    }
}
