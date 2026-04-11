<?php
declare(strict_types=1);

require_once __DIR__ . '/config/config.php';
require_once __DIR__ . '/middleware/cors.php';
require_once __DIR__ . '/middleware/auth.php';
require_once __DIR__ . '/lib/CardValidator.php';
require_once __DIR__ . '/lib/PaymentProcessor.php';
require_once __DIR__ . '/lib/Response.php';

// Handle CORS
handlePreflight();
applyCorsHeaders();
header('Content-Type: application/json; charset=utf-8');

// Parse request
$method   = $_SERVER['REQUEST_METHOD'];
$uri      = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri      = rtrim(str_replace('/php-gateway', '', $uri), '/');
$segments = array_filter(explode('/', $uri));
$segments = array_values($segments);

// Read JSON body
$body = [];
$raw  = file_get_contents('php://input');
if ($raw) {
    $body = json_decode($raw, true) ?? [];
}

// Route dispatcher using PHP 8 match
$route = "$method $uri";

// Extract dynamic segment for /api/payment/status/{id}
$transactionId = null;
if (preg_match('#^/api/payment/status/(.+)$#', $uri, $m)) {
    $transactionId = $m[1];
    $route = 'GET /api/payment/status/{id}';
}

try {
    match ($route) {

        // ── Health ───────────────────────────────────────────────────────────
        'GET /api/health' => Response::ok([
            'status'  => 'ok',
            'service' => 'PHP Payment Gateway',
            'version' => APP_VERSION,
            'env'     => APP_ENV,
            'time'    => date('c'),
        ]),

        // ── Process Payment ──────────────────────────────────────────────────
        'POST /api/payment/process' => (function () use ($body): never {
            $payload = requireAuth();
            $userId  = $payload['userId'] ?? 'unknown';
            $method  = $body['method'] ?? 'card';

            if ($method === 'paypal') {
                $result = PaymentProcessor::processPayPal($body, $userId);
            } else {
                $result = PaymentProcessor::processCard($body, $userId);
            }

            if (!$result['success']) {
                if (isset($result['data'])) {
                    Response::paymentRequired($result['data'], $result['error']);
                }
                Response::badRequest($result['error']);
            }

            Response::ok($result['data'], 'Pago procesado exitosamente');
        })(),

        // ── Verify Transaction ───────────────────────────────────────────────
        'POST /api/payment/verify' => (function () use ($body): never {
            requireAuth();
            $txId = $body['transactionId'] ?? '';
            if (!$txId) Response::badRequest('transactionId requerido');

            $result = PaymentProcessor::verify($txId);
            if (!$result['success']) Response::notFound($result['error']);

            Response::ok($result['data']);
        })(),

        // ── Status ───────────────────────────────────────────────────────────
        'GET /api/payment/status/{id}' => (function () use ($transactionId): never {
            requireAuth();
            if (!$transactionId) Response::badRequest('transactionId requerido');

            $result = PaymentProcessor::getStatus($transactionId);
            if (!$result['success']) Response::notFound($result['error']);

            Response::ok($result['data']);
        })(),

        // ── 404 ──────────────────────────────────────────────────────────────
        default => Response::notFound("Ruta no encontrada: $route"),
    };
} catch (Throwable $e) {
    Response::serverError(APP_ENV === 'development' ? $e->getMessage() : 'Error interno');
}
