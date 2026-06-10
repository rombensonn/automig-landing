<?php
declare(strict_types=1);

const ALLOWED_SERVICES = [
    'Ремонт ДВС',
    'Техническое обслуживание',
    'Замена масла АКПП',
    'Замена масла в Двигателе',
    'Компьютерная диагностика',
    'Диагностика авто',
    'Другое из карточки АвтоМиг',
];

function wants_json(): bool
{
    $accept = $_SERVER['HTTP_ACCEPT'] ?? '';
    return strpos($accept, 'application/json') !== false;
}

function respond(array $payload, int $statusCode = 200): void
{
    http_response_code($statusCode);

    if (wants_json()) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE);
        exit;
    }

    header('Content-Type: text/html; charset=utf-8');
    $title = !empty($payload['ok']) ? 'Заявка принята' : 'Заявка не отправлена';
    $message = htmlspecialchars((string) ($payload['message'] ?? ''), ENT_QUOTES, 'UTF-8');

    echo '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700;800&display=swap" rel="stylesheet"><title>' . $title . '</title></head><body>';
    echo '<main style="font-family:Inter,sans-serif;max-width:640px;margin:40px auto;padding:0 20px;line-height:1.5">';
    echo '<h1>' . $title . '</h1><p>' . $message . '</p><p><a href="index.html">Вернуться на сайт</a></p>';
    echo '</main></body></html>';
    exit;
}

function clean_text(string $value, int $maxLength): string
{
    $value = trim($value);
    $value = preg_replace('/\s+/u', ' ', $value) ?? '';

    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $maxLength, 'UTF-8');
    }

    return substr($value, 0, $maxLength);
}

function text_length(string $value): int
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($value, 'UTF-8');
    }

    return strlen($value);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond([
        'ok' => false,
        'message' => 'Форма принимает только POST-запросы.',
    ], 405);
}

if (!empty($_POST['website'] ?? '')) {
    respond([
        'ok' => true,
        'message' => 'Заявка принята.',
    ]);
}

$name = clean_text((string) ($_POST['name'] ?? ''), 100);
$phone = clean_text((string) ($_POST['phone'] ?? ''), 40);
$service = clean_text((string) ($_POST['service'] ?? ''), 120);
$message = clean_text((string) ($_POST['message'] ?? ''), 1200);
$preferredTime = clean_text((string) ($_POST['preferred_time'] ?? ''), 120);
$consent = (string) ($_POST['consent'] ?? '');
$phoneDigits = preg_replace('/\D/', '', $phone) ?? '';

$errors = [];

if (text_length($name) < 2) {
    $errors[] = 'Укажите имя.';
}

if (strlen($phoneDigits) < 10) {
    $errors[] = 'Укажите телефон с кодом города или оператора.';
}

if (!in_array($service, ALLOWED_SERVICES, true)) {
    $errors[] = 'Выберите услугу из списка.';
}

if ($consent !== 'yes') {
    $errors[] = 'Подтвердите согласие на обработку данных.';
}

if ($errors !== []) {
    respond([
        'ok' => false,
        'message' => implode(' ', $errors),
    ], 422);
}

$filePath = __DIR__ . DIRECTORY_SEPARATOR . 'leads.csv';
$isNewFile = !file_exists($filePath);
$handle = fopen($filePath, 'ab');

if ($handle === false) {
    respond([
        'ok' => false,
        'message' => 'Не удалось сохранить заявку. Позвоните в АвтоМиг: +7 (920) 531-98-60.',
    ], 500);
}

flock($handle, LOCK_EX);

if ($isNewFile) {
    fputcsv($handle, [
        'created_at',
        'name',
        'phone',
        'service',
        'message',
        'preferred_time',
        'ip',
        'user_agent',
    ], ';', '"', '\\');
}

fputcsv($handle, [
    date('c'),
    $name,
    $phone,
    $service,
    $message,
    $preferredTime,
    $_SERVER['REMOTE_ADDR'] ?? '',
    $_SERVER['HTTP_USER_AGENT'] ?? '',
], ';', '"', '\\');

flock($handle, LOCK_UN);
fclose($handle);

respond([
    'ok' => true,
    'message' => 'Заявка принята. АвтоМиг сможет связаться по указанному номеру.',
]);
