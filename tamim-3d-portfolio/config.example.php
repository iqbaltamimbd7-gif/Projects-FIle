<?php
declare(strict_types=1);
// Credentials belong only in this PHP file. Keep backups outside the web root.
return [
    'host' => 'localhost',
    'port' => 3306,
    'database' => 'tamim_courtyard',
    'username' => 'tamim',
    'password' => 'CHANGE_ME',
    'create_database_if_missing' => true,
    // Configure an admin password OR enable cPanel Directory Privacy for /admin/.
    'use_directory_privacy' => false,
    'admin_username' => 'admin',
    'admin_password' => '',
    'admin_password_hash' => '',
];
