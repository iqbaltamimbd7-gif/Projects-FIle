<?php
// Your Company admin portal — DEMO API.
// Serves sample data only: no database, no real records, and nothing is saved.
// Visitors enter as Guest Admin (desktop/mobile) or Guest Worker (worker/) via the guest agreement on login.html.
declare(strict_types=1);

$action = (string)($_GET['action'] ?? $_POST['action'] ?? '');
$dir = __DIR__ . '/demo-data';

function out(array $data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function send_file(string $path, string $type, string $name, bool $download = false): void {
    if (!is_file($path)) { http_response_code(404); exit('Not found'); }
    header('Content-Type: ' . $type);
    header('Cache-Control: public, max-age=86400');
    header('Content-Disposition: ' . ($download ? 'attachment' : 'inline') . '; filename="' . $name . '"');
    readfile($path);
    exit;
}
function day(int $offset): string { return date('Y-m-d', time() + $offset * 86400); }
// Sample passport numbers: only the first two characters are shown, the rest is hidden.
function passport_mask(int $i): string { $p = ['EM','EN','EP','ER','ES','ET','EU','EV','EW','EX','EY','EZ','AB','AC']; return $p[$i % 14] . '*******'; }

/* ---------------- sample workers, projects and money ---------------- */
$names = ['AHMAD RAZIF','MD KAMAL HOSSAIN','RAHIM UDDIN','SITI NORHAYATI','ABDUL KARIM','JAHANGIR ALAM','SOHEL RANA',
          'DELWAR HOSSAIN','RUBEL SHEIKH','KAMRUL HASAN','MIZANUR RAHMAN','NURUL HAQUE','SHAHIN MIAH','FARUK AHMED'];
$roles = ['Site Supervisor','Foreman','Steel Worker','Site Admin','Carpenter','Mason','Welder','General Worker',
          'General Worker','Bar Bender','Electrician','Plumber','General Worker','Crane Operator'];
$sites = ['Riverside Residences','Riverside Residences','Riverside Residences','Riverside Residences','Hilltop Towers Block C','Hilltop Towers Block C',
          'Hilltop Towers Block C','Harbour Logistics Warehouse','Harbour Logistics Warehouse','Riverside Residences','Hilltop Towers Block C',
          'Harbour Logistics Warehouse','Riverside Residences','Hilltop Towers Block C'];
$cidbOffsets = [400, 25, -10, null, 200, 50, 300, null, 5, 180, 90, null, 700, 40];
$workers = [];
foreach ($names as $i => $n) {
    $hasCidb = $cidbOffsets[$i] !== null;
    $workers[] = [
        'passport' => passport_mask($i), 'name' => $n, 'role' => $roles[$i], 'site' => $sites[$i],
        'rate' => 100 + $i * 5, 'cidb' => $hasCidb ? 'YES' : 'NO', 'cidbDate' => $hasCidb ? day($cidbOffsets[$i]) : '',
        'payments' => new stdClass(),
        'email' => strtolower(str_replace(' ', '.', $n)) . '@example.com',
        'mobile' => '+60 1' . (1 + $i % 8) . '-' . (2000 + $i * 137) . ' ' . (3000 + $i * 211),
        'permitExpiry' => day(60 + $i * 23),
        'photo' => 'demo-data/photos/w' . ($i + 1) . '.jpg', 'gender' => $i === 3 ? 'female' : 'male',
    ];
}
$projects = [
    ['name' => 'Riverside Residences', 'location' => 'Site A, Your City', 'supervisor' => 'AHMAD RAZIF', 'status' => 'Active Construction'],
    ['name' => 'Hilltop Towers Block C', 'location' => 'Johor Bahru', 'supervisor' => 'MD KAMAL HOSSAIN', 'status' => 'Active Construction'],
    ['name' => 'Harbour Logistics Warehouse', 'location' => 'Site C, Your City', 'supervisor' => 'RAHIM UDDIN', 'status' => 'On Hold'],
];
$months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
$grids = [];
foreach ($projects as $pi => $p) {
    $g = ['claims' => [], 'salary' => []];
    foreach ($months as $mi => $m) {
        $c = (int)round((60000 + $pi * 25000) * (0.7 + (($mi * 7 + $pi * 3) % 6) / 10));
        $g['claims'][$m] = ['headers' => ['Item No','Description','Total (MYR)'], 'rows' => [
            ['1', 'Formwork and rebar works', number_format($c * 0.6, 2, '.', '')],
            ['2', 'Concreting and finishing', number_format($c * 0.4, 2, '.', '')]], 'summaryTotal' => $c];
        $g['salary'][$m] = ['headers' => ['Worker Name','Total Payment (RM)'], 'rows' => [], 'summaryTotal' => (int)round($c * (0.55 + (($mi + $pi) % 4) / 10))];
    }
    $grids[$p['name']] = $g;
}
$paid = [2400,1800,600,3000,0,1200,2400,900,300,1500,2400,0,600,2000];
$permitPayments = [];
foreach ($workers as $i => $w) {
    $permitPayments[$w['passport']] = ['2026' => ['target' => 3000, 'paid' => $paid[$i], 'status' => '', 'entries' => [], 'costItems' => []]];
}
$attendance = [];
for ($d = 0; $d < 6; $d++) {
    $date = day(-$d);
    foreach ($workers as $i => $w) { if (($i + $d) % 7 !== 0) $attendance[$date][$w['passport']] = 'P'; }
}
$state = [
    'workers' => $workers, 'projects' => $projects, 'projectGrids' => $grids, 'permitPayments' => $permitPayments,
    'permitYears' => ['2026'], 'attendance' => $attendance,
    'taxRecords' => [['year' => '2025', 'revenue' => 1850000, 'taxAmount' => 96000], ['year' => '2024', 'revenue' => 1420000, 'taxAmount' => 71000]],
    'letterHistory' => [],
];

/* ---------------- sample documents ---------------- */
$categories = [
    ['key' => 'SSM', 'label' => 'SSM'], ['key' => 'CIDB', 'label' => 'CIDB'], ['key' => 'MAJLIS', 'label' => 'Majlis'],
    ['key' => 'EPF', 'label' => 'EPF'], ['key' => 'LHDN', 'label' => 'LHDN / Tax'], ['key' => 'BANK', 'label' => 'Bank Statement'],
    ['key' => 'AGREEMENT', 'label' => 'Agreements'], ['key' => 'OTHER', 'label' => 'Other'],
];
$docFile = ['SSM' => 'ssm', 'CIDB' => 'cidb', 'MAJLIS' => 'majlis', 'EPF' => 'epf', 'LHDN' => 'lhdn', 'BANK' => 'bank', 'AGREEMENT' => 'agreement', 'OTHER' => 'salary'];
$docCount = ['SSM' => 2, 'CIDB' => 2, 'MAJLIS' => 1, 'EPF' => 4, 'LHDN' => 3, 'BANK' => 5, 'AGREEMENT' => 3, 'OTHER' => 2];
$documents = []; $id = 100;
foreach ($docCount as $cat => $n) {
    for ($k = 0; $k < $n; $k++) {
        $expiry = $cat === 'LHDN' && $k === 0 ? day(-5) : ($cat === 'MAJLIS' ? day(30) : day(300 + $k * 30));
        $documents[] = ['id' => $id, 'category' => $cat, 'title' => ucfirst(strtolower($cat)) . ' document ' . ($k + 1),
            'original_name' => $docFile[$cat] . '-' . ($k + 1) . '.pdf', 'source' => 'company', 'project' => $projects[$k % 3]['name'],
            'issue_date' => day(-200 + $k * 20), 'expiry_date' => $expiry, 'status' => 'ACTIVE', 'uploaded_at' => day(-10 - $k) . ' 10:00',
            'file' => $docFile[$cat]];
        $id++;
    }
}
$workerDocs = [
    ['id' => 1, 'doc_type' => 'Passport', 'original_name' => 'passport-sample.pdf', 'uploaded_at' => day(-40) . ' 09:12', 'file' => 'passport'],
    ['id' => 2, 'doc_type' => 'Visa', 'original_name' => 'work-permit-sample.pdf', 'uploaded_at' => day(-38) . ' 11:40', 'file' => 'visa'],
    ['id' => 3, 'doc_type' => 'CIDB', 'original_name' => 'cidb-green-card-sample.pdf', 'uploaded_at' => day(-20) . ' 15:05', 'file' => 'cidb'],
    ['id' => 4, 'doc_type' => 'Salary Slip', 'original_name' => 'salary-slip-oct.pdf', 'uploaded_at' => day(-3) . ' 18:30', 'file' => 'salary'],
];

/* ---------------- worker portal: faces, leave, payments, bank ---------------- */
$faces = [];
foreach ($workers as $i => $w) {
    $status = in_array($i, [4, 9], true) ? 'pending' : ($i === 11 ? 'rejected' : 'approved');
    $faces[] = ['id' => $i + 1, 'worker_name' => $w['name'], 'passport_no' => $w['passport'], 'enrolled' => true, 'status' => $status,
        'enrolled_at' => day(-30 + $i) . ' 08:' . str_pad((string)(10 + $i), 2, '0', STR_PAD_LEFT),
        'admin_note' => $status === 'rejected' ? 'Photo was blurry, please retake.' : ''];
}
$leave = [
    ['id' => 1, 'worker_name' => 'SOHEL RANA', 'passport_no' => passport_mask(6), 'email' => 'sohel.rana@example.com', 'mobile' => '+60 17-2822 4266',
     'leave_type' => 'Medical leave (MC)', 'start_date' => day(-1), 'end_date' => day(1), 'reason' => 'Fever, clinic MC attached.', 'status' => 'pending', 'created_at' => day(-1) . ' 07:45'],
    ['id' => 2, 'worker_name' => 'RUBEL SHEIKH', 'passport_no' => passport_mask(8), 'email' => 'rubel.sheikh@example.com', 'mobile' => '+60 11-3096 4688',
     'leave_type' => 'Annual leave', 'start_date' => day(7), 'end_date' => day(9), 'reason' => 'Family event.', 'status' => 'pending', 'created_at' => day(-2) . ' 21:10'],
];
$payments = [
    ['id' => 1, 'worker_name' => 'MD KAMAL HOSSAIN', 'passport_no' => passport_mask(1), 'amount' => 600, 'payment_date' => day(-2), 'note' => 'Permit renewal instalment', 'has_receipt' => false],
    ['id' => 2, 'worker_name' => 'ABDUL KARIM', 'passport_no' => passport_mask(4), 'amount' => 300, 'payment_date' => day(-1), 'note' => 'Levy payment', 'has_receipt' => false],
];
$bank = [
    ['id' => 1, 'worker_name' => 'JAHANGIR ALAM', 'passport_no' => passport_mask(5), 'passport_name' => 'JAHANGIR ALAM', 'bank_name' => 'Sample Bank Berhad', 'account_number' => '1640 0000 1188', 'status' => 'pending'],
];
$cards = [];
foreach ($workers as $i => $w) {
    $cards[] = ['id' => $i + 1, 'worker_name' => $w['name'], 'name' => $w['name'], 'passport_no' => $w['passport'], 'site_name' => $w['site'],
        'account_status' => 'active', 'card_status' => $i === 7 ? 'revoked' : 'active', 'issued_at' => day(-60 + $i)];
}
$locations = [
    ['id' => 1, 'site_name' => 'Riverside Residences', 'latitude' => 1.4123, 'longitude' => 103.6011, 'radius_m' => 180, 'enabled' => true],
    ['id' => 2, 'site_name' => 'Hilltop Towers Block C', 'latitude' => 1.5262, 'longitude' => 103.7911, 'radius_m' => 150, 'enabled' => true],
    ['id' => 3, 'site_name' => 'Harbour Logistics Warehouse', 'latitude' => 1.4180, 'longitude' => 103.6471, 'radius_m' => 200, 'enabled' => false],
];
$records = [];
foreach ($workers as $i => $w) {
    if ($i % 5 === 4) continue;
    $records[] = ['id' => $i + 1, 'worker_name' => $w['name'], 'passport_no' => $w['passport'], 'site_name' => $w['site'],
        'attendance_date' => day(0), 'entry_time' => '07:' . str_pad((string)(30 + $i), 2, '0', STR_PAD_LEFT), 'exit_time' => '',
        'status' => 'inside', 'distance_m' => 20 + $i * 7, 'face_match' => 'matched'];
}
$salary = [];
foreach ($workers as $i => $w) {
    $salary[] = ['worker_id' => $i + 1, 'worker_name' => $w['name'], 'passport_no' => $w['passport'], 'basic_rate' => 9 + ($i % 4),
        'ot_rate' => 13.5, 'sunday_rate' => 18, 'holiday_rate' => 27, 'shift_start' => '08:00', 'shift_end' => '17:00'];
}

/* ---------------- guest worker portal (worker/) ---------------- */
// The guest worker is signed in by the cookie sayma_demo_worker=1, set by the "Guest Worker" choice.
if (str_starts_with($action, 'worker_') && !in_array($action, ['worker_login', 'worker_register'], true)) {
    $wSigned = ($_COOKIE['sayma_demo_worker'] ?? '') === '1';
    if ($action === 'worker_logout') {
        setcookie('sayma_demo_worker', '', ['expires' => time() - 3600, 'path' => rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/', 'samesite' => 'Lax', 'secure' => true]);
        out(['ok' => true]);
    }
    if (!$wSigned) out(['ok' => false, 'worker_auth_required' => true, 'error' => 'Please use Continue as Guest → Guest Worker.'], 401);
    $me = $workers[1];
    $slips = [];
    for ($m = 1; $m <= 6; $m++) {
        $gross = 2400 + ($m % 3) * 150; $ded = 180 + ($m % 2) * 20;
        $slips[] = ['id' => $m, 'pay_period' => date('Y-m', strtotime("first day of -$m month")), 'uploaded_at' => date('Y-m-d 10:15', strtotime("first day of -" . ($m - 1) . " month +2 days")),
                    'gross_amount' => $gross, 'deductions_amount' => $ded, 'net_amount' => $gross - $ded, 'original_filename' => 'salary-slip-sample.pdf'];
    }
    switch ($action) {
        case 'worker_session': out(['ok' => true, 'demo' => true, 'must_set_password' => false, 'name' => $me['name']]);
        case 'worker_dashboard':
            $y = date('Y'); $py = (string)((int)$y - 1);
            out(['ok' => true, 'demo' => true,
                'worker' => ['name' => $me['name'], 'role' => $me['role'], 'site' => $me['site'], 'status' => 'Active', 'passport' => $me['passport'], 'email' => $me['email'], 'mobile' => $me['mobile']],
                'payments' => [
                    $y => ['target' => 3000, 'paid' => 1800, 'entries' => [
                        ['id' => 'P-' . $y . '-03', 'date' => day(-12), 'amount' => 600, 'note' => 'Permit renewal instalment 3'],
                        ['id' => 'P-' . $y . '-02', 'date' => day(-70), 'amount' => 600, 'note' => 'Permit renewal instalment 2'],
                        ['id' => 'P-' . $y . '-01', 'date' => day(-130), 'amount' => 600, 'note' => 'Permit renewal instalment 1']]],
                    $py => ['target' => 2500, 'paid' => 2500, 'entries' => [
                        ['id' => 'P-' . $py . '-02', 'date' => day(-300), 'amount' => 1500, 'note' => 'Levy and permit payment'],
                        ['id' => 'P-' . $py . '-01', 'date' => day(-360), 'amount' => 1000, 'note' => 'Medical check-up and insurance']]],
                ],
                'submissions' => [
                    ['id' => 1, 'amount' => 600, 'payment_date' => day(-2), 'note' => 'Permit renewal instalment 4', 'status' => 'pending', 'submitted_at' => day(-2) . ' 18:40', 'has_receipt' => true],
                    ['id' => 2, 'amount' => 600, 'payment_date' => day(-12), 'note' => 'Permit renewal instalment 3', 'status' => 'approved', 'submitted_at' => day(-12) . ' 19:05', 'admin_note' => 'Received, thank you.', 'has_receipt' => true],
                ]]);
        case 'worker_salary_slips': out(['ok' => true, 'slips' => $slips]);
        case 'worker_bank_account':
            out(['ok' => true, 'requests' => [['id' => 1, 'bank_name' => 'SAMPLE', 'status' => 'approved', 'account_number' => '16**********88',
                'account_name' => $me['name'], 'created_at' => day(-45) . ' 11:20', 'admin_note' => 'Sample account for the demo.']]]);
        case 'worker_view_salary_slip': send_file("$dir/docs/salary.pdf", 'application/pdf', 'salary-slip-sample.pdf', isset($_GET['download']));
        case 'worker_view_payment_receipt': send_file("$dir/docs/bank.pdf", 'application/pdf', 'receipt-sample.pdf');
        default: out(['ok' => true, 'demo' => true, 'message' => 'Demo mode: this is a sample website, nothing is saved.']);
    }
}

/* ---------------- files ---------------- */
$publicActions = ['setup_status', 'login', 'logout', 'worker_login', 'google_start', 'worker_register', 'register_first_admin'];
if (!(($_COOKIE['sayma_demo'] ?? '') === '1') && !in_array($action, $publicActions, true)) out(['ok' => false, 'error' => 'Please sign in (demo).'], 401);
if ($action === 'admin_view_worker_face_photo' || $action === 'admin_view_face_scan_photo') {
    $n = max(1, min(14, (int)($_GET['id'] ?? 1)));
    send_file("$dir/photos/w$n.jpg", 'image/jpeg', "worker-$n.jpg");
}
if ($action === 'view_document') {
    $want = (int)($_GET['id'] ?? 0); $file = 'ssm';
    foreach ($documents as $d) { if ($d['id'] === $want) { $file = $d['file']; break; } }
    send_file("$dir/docs/$file.pdf", 'application/pdf', "$file-sample.pdf", isset($_GET['download']));
}
if (in_array($action, ['view_worker_document','admin_view_worker_salary_slip','admin_view_salary_draft','admin_view_worker_payment_receipt',
                       'admin_view_worker_leave_mc','admin_view_worker_attendance_proof','view_claim_pdf'], true)) {
    $map = ['view_worker_document' => null, 'admin_view_worker_salary_slip' => 'salary', 'admin_view_salary_draft' => 'salary',
            'admin_view_worker_payment_receipt' => 'bank', 'admin_view_worker_leave_mc' => 'visa', 'admin_view_worker_attendance_proof' => 'cidb', 'view_claim_pdf' => 'agreement'];
    $file = $map[$action];
    if ($file === null) { $want = (int)($_GET['id'] ?? 0); $file = 'passport'; foreach ($workerDocs as $d) if ($d['id'] === $want) $file = $d['file']; }
    send_file("$dir/docs/$file.pdf", 'application/pdf', "$file-sample.pdf");
}

/* ---------------- JSON actions ---------------- */
// A demo "session" is just a cookie set by the Guest button or by signing in with any username.
$signedIn = ($_COOKIE['sayma_demo'] ?? '') === '1';
$guestName = substr(preg_replace('/[^\p{L}\p{N} .\'-]/u', '', (string)($_COOKIE['sayma_demo_name'] ?? 'Guest')), 0, 40) ?: 'Guest';
function demo_cookie(string $v, int $ttl): void { setcookie('sayma_demo', $v, ['expires' => time() + $ttl, 'path' => rtrim(dirname($_SERVER['SCRIPT_NAME']), '/') . '/', 'samesite' => 'Lax', 'secure' => true]); }
switch ($action) {
    case 'setup_status':
        out(['ok' => true, 'configured' => true, 'demo' => true, 'logged_in' => $signedIn, 'role' => $signedIn ? 'admin' : '', 'username' => $signedIn ? $guestName . ' (demo)' : '']);
    case 'login':
        demo_cookie('1', 86400 * 7); out(['ok' => true, 'role' => 'admin', 'demo' => true]);
    case 'worker_login': case 'google_start': case 'worker_register': case 'register_first_admin':
        out(['ok' => false, 'error' => 'Sign-in is turned off in this demo. Use “Continue as Guest” and pick Guest Admin or Guest Worker.'], 403);
    case 'get_state': out(['ok' => true, 'state' => $state]);
    case 'logout': demo_cookie('', -3600); out(['ok' => true]);
    case 'list_documents':
        out(['ok' => true, 'documents' => array_map(fn($d) => array_diff_key($d, ['file' => 1]), $documents)]);
    case 'list_document_categories': out(['ok' => true, 'categories' => $categories]);
    case 'list_worker_documents': out(['ok' => true, 'documents' => array_map(fn($d) => array_diff_key($d, ['file' => 1]), $workerDocs)]);
    case 'document_history': out(['ok' => true, 'history' => [['at' => day(-3) . ' 10:00', 'by' => 'Guest (demo)', 'event' => 'Uploaded']]]);
    case 'get_worker_payment_ledger': out(['ok' => true, 'records' => [], 'years' => ['2026']]);
    case 'get_project_financials': out(['ok' => true, 'financials' => [], 'rows' => []]);
    case 'admin_list_worker_faces': out(['ok' => true, 'faces' => $faces, 'reviews' => [], 'scans' => [], 'match_threshold' => 0.5, 'ai_enabled' => true]);
    case 'admin_list_worker_leave_requests': out(['ok' => true, 'requests' => $leave]);
    case 'admin_list_worker_portal_requests': out(['ok' => true, 'accounts' => [], 'payments' => $payments]);
    case 'admin_worker_portal_notifications': out(['ok' => true, 'pending_accounts' => 0, 'pending_payments' => count($payments), 'pending_leave' => count($leave)]);
    case 'admin_list_worker_bank_requests': out(['ok' => true, 'requests' => $bank]);
    case 'admin_worker_cards_list': out(['ok' => true, 'cards' => $cards]);
    case 'admin_list_worker_attendance_locations': out(['ok' => true, 'locations' => $locations]);
    case 'admin_list_worker_attendance': out(['ok' => true, 'records' => $records, 'workers' => $cards, 'cards' => $cards]);
    case 'admin_list_worker_salary_settings': out(['ok' => true, 'workers' => $salary]);
    case 'vault_status': out(['ok' => true, 'configured' => false, 'pin_configured' => false]);
    case 'document_intake_status': out(['ok' => true, 'configured' => false, 'enabled' => false]);
}

// Anything that would change data: accept it, but save nothing.
if ($_SERVER['REQUEST_METHOD'] === 'POST' || preg_match('/^(save|upload|delete|rename|update|add|assign|create|admin_(save|review|upload|delete|worker_card)|vault_(save|set|setup|delete|reveal)|migrate|analyze|ai_)/', $action)) {
    out(['ok' => true, 'demo' => true, 'message' => 'Demo mode: changes are not saved.']);
}
out(['ok' => true, 'items' => [], 'rows' => [], 'documents' => [], 'records' => [], 'requests' => [], 'categories' => [],
     'tools' => [], 'projects' => [], 'data' => [], 'list' => [], 'drafts' => [], 'slips' => [], 'workers' => [],
     'configured' => false, 'pin_configured' => false]);
