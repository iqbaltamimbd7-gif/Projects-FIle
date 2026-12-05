<?php
// Copy to config.php (or ../titech-config.php, outside the web root) and fill in.
return [
  'db_host' => 'localhost',
  'db_name' => 'titech_beauty',
  'db_user' => 'titech',
  'db_pass' => 'CHANGE_ME',
  'admin_user' => 'admin',
  // php -r "echo password_hash('your-admin-password', PASSWORD_DEFAULT);"
  'admin_password_hash' => '',
];
