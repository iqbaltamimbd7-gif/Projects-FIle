-- TITECH Beauty account / OTP / wallet migration for MariaDB 10.11+
-- Non-destructive: existing products, orders, order_items and store_settings rows are retained.
CREATE TABLE IF NOT EXISTS customers (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 full_name VARCHAR(160) NOT NULL,
 email VARCHAR(190) NOT NULL,
 phone VARCHAR(50) DEFAULT NULL,
 password_hash VARCHAR(255) NOT NULL,
 email_verified_at DATETIME DEFAULT NULL,
 status ENUM('pending','active','suspended') NOT NULL DEFAULT 'pending',
 wallet_balance DECIMAL(12,2) NOT NULL DEFAULT 0.00,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uq_customers_email(email), KEY idx_customers_status(status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS customer_otps (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 customer_id BIGINT UNSIGNED NOT NULL,
 purpose ENUM('verify_email','reset_password') NOT NULL,
 otp_hash VARCHAR(255) NOT NULL,
 expires_at DATETIME NOT NULL,
 attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
 consumed_at DATETIME DEFAULT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY idx_otp_customer_purpose(customer_id,purpose,created_at),
 CONSTRAINT fk_titech_otp_customer FOREIGN KEY(customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS customer_addresses (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 customer_id BIGINT UNSIGNED NOT NULL,
 label VARCHAR(80) DEFAULT 'Home', recipient_name VARCHAR(160) NOT NULL,
 phone VARCHAR(50) NOT NULL, address TEXT NOT NULL, is_default TINYINT(1) NOT NULL DEFAULT 0,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY idx_address_customer(customer_id),
 CONSTRAINT fk_titech_address_customer FOREIGN KEY(customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS wallet_transactions (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 customer_id BIGINT UNSIGNED NOT NULL,
 type ENUM('topup','purchase','refund','adjustment') NOT NULL,
 amount DECIMAL(12,2) NOT NULL,
 status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
 reference VARCHAR(100) DEFAULT NULL,
 receipt_path VARCHAR(500) DEFAULT NULL,
 note VARCHAR(500) DEFAULT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 reviewed_at DATETIME DEFAULT NULL,
 KEY idx_wallet_customer(customer_id,created_at), KEY idx_wallet_status(status),
 CONSTRAINT fk_titech_wallet_customer FOREIGN KEY(customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_id BIGINT UNSIGNED NULL;
ALTER TABLE orders ADD KEY IF NOT EXISTS idx_orders_customer(customer_id);
INSERT INTO store_settings(setting_key,setting_value) VALUES
('smtp_host',''),('smtp_port','587'),('smtp_encryption','tls'),('smtp_username',''),('smtp_password_enc',''),('smtp_from_email',''),('smtp_from_name','TITECH Beauty'),('smtp_enabled','0'),('otp_expiry_minutes','10')
ON DUPLICATE KEY UPDATE setting_key=VALUES(setting_key);
