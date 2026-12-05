# TITECH Beauty — PHP e-commerce store

**Live demo:** https://titechinc.com/tamim/demo/titech-beauty/ (sample catalogue)

A beauty-products store written in plain PHP with MariaDB/MySQL.

## Features
- Product catalogue with categories, search, product pages and related items
- AJAX cart with popup and sound feedback, checkout with payment-receipt upload, and order numbers
- Customer accounts: register, email OTP verification, login, forgot/reset password, profile and addresses
- Wallet: top-up requests with receipt upload, admin approval, and purchases from wallet balance
- Admin: products (add/edit/stock), customers, store and SMTP settings
- Security: PDO prepared statements, CSRF tokens, password hashing, MIME-checked uploads, and the config file kept outside the web root

## Setup
1. Create a database, then import `sql/schema.sql` followed by `sql/account_system_migration.sql`.
2. Copy `config.example.php` to `../titech-config.php` (outside the web root) or to `config.php`, then fill it in.
3. Upload the files to PHP 8.1+ hosting.

`sql/schema.sql` also adds a sample catalogue (273 demo products using the SVG images in `uploads/products/`).

Demo customer login: `demo@titech.demo` / `Demo@1234`.
