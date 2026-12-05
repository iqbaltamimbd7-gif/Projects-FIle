<?php
// TITECH shared bootstrap. Keep config outside public_html.
if (session_status() !== PHP_SESSION_ACTIVE) { session_start(); }
// Looks for config outside the web root first, then next to this file.
$configFile = getenv('TITECH_CONFIG') ?: (is_file(dirname(__DIR__).'/titech-config.php') ? dirname(__DIR__).'/titech-config.php' : __DIR__.'/config.php');
if (!is_file($configFile)) { http_response_code(500); exit('Store configuration is missing.'); }
$config = require $configFile;
$host = $config['db_host'] ?? 'localhost'; $db = $config['db_name'] ?? ''; $user = $config['db_user'] ?? ''; $pass = $config['db_pass'] ?? '';
try { $pdo = new PDO("mysql:host={$host};dbname={$db};charset=utf8mb4", $user, $pass, [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES=>false]); }
catch (Throwable $e) { error_log('TITECH DB connection: '.$e->getMessage()); http_response_code(503); exit('Store temporarily unavailable.'); }
if (!function_exists('h')) { function h($v): string { return htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8'); } }
if (!function_exists('titech_csrf')) { function titech_csrf(): string { if(empty($_SESSION['titech_csrf'])) $_SESSION['titech_csrf']=bin2hex(random_bytes(32)); return $_SESSION['titech_csrf']; } }
if (!function_exists('titech_check_csrf')) { function titech_check_csrf(): bool { return isset($_POST['_csrf'],$_SESSION['titech_csrf']) && hash_equals($_SESSION['titech_csrf'],(string)$_POST['_csrf']); } }
if (!function_exists('admin_required')) { function admin_required(): void { if (empty($_SESSION['titech_products_admin'])) { header('Location: admin-products.php'); exit; } } }
