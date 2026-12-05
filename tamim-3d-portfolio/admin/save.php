<?php
http_response_code(410);
header('Content-Type: application/json');
echo '{"error":"This legacy editor has been retired. Use the admin dashboard."}';
