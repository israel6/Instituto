<?php
class Response
{
    private static function send(int $code, array $body): never
    {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($body, JSON_UNESCAPED_UNICODE);
        exit;
    }

    public static function ok(array $data, string $message = 'OK'): never
    {
        self::send(200, ['success' => true, 'message' => $message, 'data' => $data]);
    }

    public static function created(array $data, string $message = 'Created'): never
    {
        self::send(201, ['success' => true, 'message' => $message, 'data' => $data]);
    }

    public static function badRequest(string $error): never
    {
        self::send(400, ['success' => false, 'error' => $error]);
    }

    public static function unauthorized(string $error = 'No autorizado'): never
    {
        self::send(401, ['success' => false, 'error' => $error]);
    }

    public static function notFound(string $error = 'No encontrado'): never
    {
        self::send(404, ['success' => false, 'error' => $error]);
    }

    public static function serverError(string $error = 'Error interno del servidor'): never
    {
        self::send(500, ['success' => false, 'error' => $error]);
    }

    public static function paymentRequired(array $data, string $error): never
    {
        http_response_code(402);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'error' => $error, 'data' => $data], JSON_UNESCAPED_UNICODE);
        exit;
    }
}
