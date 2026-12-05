TITECH BEAUTY – ACCOUNT + EMAIL OTP + SMTP ADMIN + WALLET BASE
============================================================

এই প্যাকেজটি তোমার পাঠানো বর্তমান ZIP-এর উপর তৈরি। Product image folder, index.php-এর Cart AJAX/Popup/Sound, product.php, cart.php এবং admin-products.php রাখা হয়েছে। checkout.php-তে থাকা ভুল Python source সরিয়ে PHP Checkout পুনর্লিখন করা হয়েছে।

INSTALL (প্রথমে staging/কপি সাইটে পরীক্ষা করো)
1) public_html-এর বর্তমান ফাইলের একটি সম্পূর্ণ ZIP backup রাখো।
2) এই ZIP-এর ফাইলগুলো public_html-এ upload/overwrite করো। src/config.php কখনো public_html-এ upload করবে না।
3) phpMyAdmin-এ সঠিক database titechin_shop নির্বাচন করে sql/account_system_migration.sql Import করো। এটি customers, customer_otps, customer_addresses, wallet_transactions টেবিল বানায় এবং orders-এ nullable customer_id যোগ করে। পুরোনো products/orders/order_items ডেটা drop করে না।
4) Hosting config path /home/titechin/src/config.php-ই রাখা হয়েছে। titech-bootstrap.php ওই ফাইল থেকে DB credentials নেয়।
5) SMTP Admin: https://titechinc.com/admin-settings.php (আগের admin-products.php-তে ব্যবহৃত একই admin login session)। Host, Port, TLS/SSL, Username, Password, Sender Email, Sender Name বসাও। Enable SMTP OTP টিক দাও। Test Recipient দিয়ে SAVE & SEND TEST EMAIL চাপো।
6) Encryption key (recommended): /home/titechin/src/titech-mail.key নামে public_html-এর বাইরে একটি ফাইল বানিয়ে কমপক্ষে 32 random characters রাখো। এই ফাইল web accessible হবে না। SMTP password Admin-এ আবার save করো যাতে dedicated key দিয়ে encrypt হয়। এই key হারালে saved SMTP password decrypt করা যাবে না; নতুন SMTP password save করতে হবে.
7) Register: /register.php. Email OTP: /verify-email.php. Login: /login.php. Customer dashboard: /account.php. Wallet: /wallet.php. Admin customer/wallet review: /admin-customers.php.
8) Favicon: favicon.svg এবং site.webmanifest root-এ রয়েছে। Browser cache clear করে পুনরায় খুলবে।

IMPORTANT LIMITATIONS / NOTES
- SMTP send implementation uses PHP OpenSSL + stream_socket_client; hosting must enable openssl, fileinfo, PDO MySQL and allow outbound SMTP to your mail host/port. If host blocks outbound SMTP, use hosting mail relay or ask hosting support.
- OTP is hashed in DB, expires based on admin setting (3–30 minutes), max 5 attempts. Resend creates a fresh code and invalidates previous code. Configure SMTP before enabling public registration.
- Wallet in this version displays balance/history and admin can approve/reject top-up transactions, but customer self-service top-up submission UI is not exposed yet; avoid advertising deposits until payment flow is added. Admin approval updates balance.
- Existing historical orders are shown by matching email when customer_id is NULL. New checkout orders attach customer_id when customer logged in.
- Email OTP requires admin SMTP setup and a real deliverable sender account. Google/social login is not configured.
- Favicon is a bespoke SVG TRI monogram; browser support for SVG favicons is modern. Clear browser cache if old icon remains.
- No production deployment can be verified from this environment. Run PHP lint and test on hosting after import.


নতুন Storefront Update:
- Homepage-এ নতুন premium hero cover banner, category navigation, service highlights এবং responsive product grid যোগ করা হয়েছে।
- uploads/titech-beauty-hero.png ফাইলটি অবশ্যই public_html/uploads/ ফোল্ডারে থাকতে হবে।
- titech-effects.js ফাইলটি public_html-এর root-এ থাকতে হবে।
- Hover ও click sound browser-এর user gesture-এর পর চালু হয়; browser autoplay policy-এর কারণে প্রথম interaction-এর আগে শব্দ নাও হতে পারে।
- Sound হলো Web Audio API দিয়ে তৈরি metallic/crystal synthesized UI effect; এটি আলাদা MP3 audio file নয়।

Product page upgrade: product.php redesigned with premium responsive layout, product details, quantity controls, add-to-bag and related products. Homepage product name and image both link to product.php.


Update 2026-11-10 — Reference sound + cart:
- First supplied reference video: short click transients extracted and added for Login/Register/OTP/Account clicks only.
- Second supplied reference video: short sound variations extracted and added for homepage/store hover and click actions.
- These are short WAV UI effects, not songs or background music.
- Product page Add to Bag now submits using fetch/AJAX and shows a confirmation popup; it will not navigate to raw JSON.
- cart.php now displays a styled Shopping Bag page on direct visit/non-AJAX submit, while retaining JSON responses for AJAX requests.
- Login/Registration/OTP background is updated to match the premium store/product visual style.
- Clear cache with Ctrl+F5 after upload.


Audio asset update (original filenames preserved):
- assets/sounds/auth-click-01.wav, auth-click-02.wav, auth-click-03.wav = login/register/OTP/account click sounds.
- assets/sounds/store-ui-01.wav and store-ui-02.wav = storefront hover sounds.
- assets/sounds/store-ui-03.wav and store-ui-04.wav = storefront button click sounds.
- assets/sounds/typing-keyboard.wav = repeating typing sound while typing in email/password/OTP/text fields; stops shortly after typing pauses.
- assets/sounds/success-chime.wav = positive confirmation chime after successful Add to Bag.
No HTML edits required for the sound mapping. Keep assets/sounds paths and titech-effects.js together in public_html.
