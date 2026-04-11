<?php
require_once __DIR__ . '/../config/config.php';

function base64UrlDecode(string $data): string {
    $remainder = strlen($data) % 4;
    if ($remainder) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    return base64_decode(strtr($data, '-_', '+/'));
}

function decodeJwt(string $token): ?array {
    $parts = explode('.', $token);
    if (count($parts) !== 3) return null;

    [$header, $payload, $signature] = $parts;

    // Verify signature (HS256)
    $expectedSig = rtrim(strtr(base64_encode(
        hash_hmac('sha256', "$header.$payload", JWT_SECRET, true)
    ), '+/', '-_'), '=');

    if (!hash_equals($expectedSig, $signature)) return null;

    $decoded = json_decode(base64UrlDecode($payload), true);

    // Check expiry
    if (isset($decoded['exp']) && $decoded['exp'] < time()) return null;

    return $decoded;
}

function requireAuth(): array {
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (!str_starts_with($authHeader, 'Bearer ')) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Token no proporcionado']);
        exit;
    }

    $token   = substr($authHeader, 7);
    $payload = decodeJwt($token);

    if ($payload === null) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Token inválido o expirado']);
        exit;
    }

    return $payload;
}
