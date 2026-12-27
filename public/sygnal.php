<?php
/*
 * Poznaje telefony z telewizorem i w razie potrzeby przekazuje między nimi wiadomości.
 * Każdy pokój to jeden plik w katalogu "dane", usuwany po dobie. Nie wymaga bazy danych.
 */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const DIR = __DIR__ . '/dane';
const ALIVE = 25;      // sekundy bez znaku od telewizora = wyłączony
const MAX_ROOMS = 300;

function out(array $r): void { echo json_encode($r, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail(string $e, int $code = 200): void { http_response_code($code); out(['err' => $e]); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('post', 405);
$raw = file_get_contents('php://input', false, null, 0, 2000001);
$in = strlen($raw) > 2000000 ? null : json_decode($raw, true, 8);
if (!is_array($in)) fail('zle-dane', 400);
$a = $in['a'] ?? '';
$code = $in['code'] ?? '';
if (!is_string($code) || !preg_match('/^[A-Z]{4}$/D', $code)) fail('noroom');
if ($a !== 'tv' && $a !== 'answer' && strlen($raw) > 100000) fail('zle-dane', 413);

if (!is_dir(DIR) && !@mkdir(DIR, 0755) && !is_dir(DIR)) fail('zapis', 500);
if (!is_file(DIR . '/.htaccess')) @file_put_contents(DIR . '/.htaccess', "Require all denied\n");
$file = DIR . "/$code.json.php"; // rozszerzenie .php: podgląd z sieci nic nie pokaże
const GUARD = "<?php exit; ?>\n";

$new = !is_file($file);
if ($new) {
    if ($a !== 'tv') fail('noroom');
    $all = glob(DIR . '/*.json.php') ?: [];
    foreach ($all as $f) if (@filemtime($f) < time() - 86400) @unlink($f);
    if (count($all) >= MAX_ROOMS) fail('pelno', 503);
}
$h = @fopen($file, 'c+');
if (!$h || !flock($h, LOCK_EX)) fail('zapis', 500);
$room = json_decode(substr((string) stream_get_contents($h), strlen(GUARD)), true);
$now = time();

function save($h, array $room): void {
    rewind($h);
    ftruncate($h, 0);
    fwrite($h, GUARD . json_encode($room, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    fflush($h);
    flock($h, LOCK_UN);
}
function texts($v, int $max, int $len): array {
    if (!is_array($v)) return [];
    return array_slice(array_values(array_filter($v, fn($m) => is_string($m) && strlen($m) <= $len)), 0, $max);
}
$key = is_string($in['key'] ?? null) ? hash('sha256', $in['key']) : '';

if ($a === 'tv') {
    if (!preg_match('/^[0-9a-f]{24}$/D', (string) (is_string($in['key'] ?? null) ? $in['key'] : ''))) fail('zle-dane', 400);
    if (is_array($room) && !hash_equals($room['key'], $key)) {
        if ($now - $room['seen'] < 600) fail('taken');
        $room = null; // kod dawno opuszczony, można go użyć ponownie
    }
    if (!is_array($room)) $room = ['key' => $key, 'offers' => [], 'answers' => [], 'up' => [], 'down' => []];
    $r = ['offers' => $room['offers'], 'up' => $room['up']];
    $room['offers'] = $room['up'] = [];
    $room['seen'] = $now;
    $room['rtc'] = !empty($in['rtc']);
    foreach (is_array($in['out'] ?? null) ? $in['out'] : [] as $id => $list) {
        if (!isset($room['down'][$id])) continue;
        $room['down'][$id]['m'] = array_slice(array_merge($room['down'][$id]['m'], texts($list, 100, 900000)), -100);
    }
    foreach ($room['down'] as $id => $d) if ($now - $d['seen'] > 60) unset($room['down'][$id]);
    foreach ($room['answers'] as $id => $d) if ($now - $d['t'] > 60) unset($room['answers'][$id]);
    save($h, $room);
    out($r);
}
if (!is_array($room)) fail('noroom');

if ($a === 'answer') {
    if (!hash_equals($room['key'], $key)) fail('noroom');
    if (is_string($in['id'] ?? null) && is_string($in['sdp'] ?? null) && strlen($in['sdp']) < 30000 && count($room['answers']) < 50) $room['answers'][$in['id']] = ['t' => $now, 'sdp' => $in['sdp']];
    save($h, $room);
    out(['ok' => 1]);
}

// ---- telefon ----
if ($now - $room['seen'] > ALIVE) fail('noroom');
$id = $in['id'] ?? null;
if ($id !== null && (!is_string($id) || !preg_match('/^[0-9a-f]{16}$/D', $id))) fail('zle-dane', 400);

if ($a === 'offer') {
    $sdp = $in['sdp'] ?? null;
    if (!is_string($sdp) || strlen($sdp) > 30000 || count($room['offers']) >= 20) fail('zle-dane', 400);
    $id = bin2hex(random_bytes(8));
    if ($room['rtc']) { $room['offers'][] = ['id' => $id, 'sdp' => $sdp]; save($h, $room); }
    out(['id' => $id, 'rtc' => $room['rtc']]);
}
if ($a === 'wait') {
    $sdp = $room['answers'][$id]['sdp'] ?? null;
    if ($sdp !== null) { unset($room['answers'][$id]); save($h, $room); }
    out(['sdp' => $sdp]);
}
if ($a === 'pad') {
    if ($id === null || !isset($room['down'][$id])) {
        if ($id !== null) fail('noroom');
        if (count($room['down']) >= 16) fail('zle-dane', 429);
        $id = bin2hex(random_bytes(8));
        $room['down'][$id] = ['m' => [], 'seen' => $now];
    }
    foreach (texts($in['out'] ?? null, 60, 8192) as $m) if (count($room['up']) < 600) $room['up'][] = ['id' => $id, 'm' => $m];
    $down = $room['down'][$id]['m'];
    $room['down'][$id] = ['m' => [], 'seen' => $now];
    save($h, $room);
    out(['id' => $id, 'down' => $down]);
}
fail('zle-dane', 400);
