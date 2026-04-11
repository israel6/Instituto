<?php
// ─── Config ───────────────────────────────────────────────────────────────────
date_default_timezone_set('UTC');

function env(string $key, mixed $default = null): mixed {
    return $_ENV[$key] ?? getenv($key) ?: $default;
}

define('JWT_SECRET', env('JWT_SECRET', 'super_secret_key_change_me_later'));
define('APP_ENV', env('APP_ENV', 'development'));
define('APP_VERSION', '1.0.0');
define('APPROVED_CARD', '4111111111111111');
define('DECLINED_CARD',  '4111111111111117');

// ─── Database Config ──────────────────────────────────────────────────────────
define('DB_HOST', env('DB_HOST', '107.161.23.45'));
define('DB_NAME', env('DB_NAME', 'superior_comison'));
define('DB_USER', env('DB_USER', 'superior_usucomision'));
define('DB_PASS', env('DB_PASS', 'd7LiA7HvYd##'));
define('DB_CHAR', 'utf8mb4');
define('DB_TABLE_USERS', 'app_user');
