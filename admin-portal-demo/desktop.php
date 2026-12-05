<?php
// Serves the admin dashboard (the file "desktop" has no extension) as HTML.
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
readfile(__DIR__ . '/desktop');
