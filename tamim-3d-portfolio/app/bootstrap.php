<?php
declare(strict_types=1);

ini_set('display_errors','0');
function cfg(): array {
    static $value;
    return $value ??= require dirname(__DIR__) . '/config.php';
}
final class HttpError extends RuntimeException {}
function problem(int $status, string $message): void { throw new HttpError($message, $status); }
function respond($value, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}
set_exception_handler(function(Throwable $err) {
    if ($err instanceof HttpError) respond(['error'=>$err->getMessage()], $err->getCode());
    if ($err instanceof PDOException && (string)$err->getCode() === '23000')
        respond(['error'=>'This change conflicts with another record. Check the linked islands, roads and projects.'],409);
    error_log('Courtyard request failed: '.get_class($err).' / '.$err->getCode());
    respond(['error'=>'Database unavailable. Check config.php, PHP extensions and the database user permissions.'],503);
});
function db(): PDO {
    static $pdo;
    if ($pdo) return $pdo;
    $c = cfg(); $name = (string)$c['database'];
    if ($name === '' || !$c['username']) problem(503,'Database connection has not been configured.');
    if (!preg_match('/^[a-zA-Z0-9_$-]{1,64}$/D',$name)) problem(503,'Check the database name in config.php.');
    $dsn='mysql:host='.$c['host'].';port='.(int)$c['port'].';charset=utf8mb4';
    $opts=[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC];
    try { $pdo=new PDO($dsn.';dbname='.$name,$c['username'],$c['password'],$opts); }
    catch(PDOException $e) {
        if (($e->errorInfo[1] ?? 0) != 1049 || empty($c['create_database_if_missing'])) throw $e;
        $pdo=new PDO($dsn,$c['username'],$c['password'],$opts);
        $pdo->exec("CREATE DATABASE IF NOT EXISTS `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $pdo->exec("USE `$name`");
    }
    require_once __DIR__.'/schema.php';
    initialize($pdo,$name);
    return $pdo;
}
function stmt(PDO $db,string $sql,array $args=[]): PDOStatement {
    $q=$db->prepare($sql); $q->execute($args); return $q;
}
function settings(): array {
    $raw=json_decode(file_get_contents(dirname(__DIR__).'/config.json'),true) ?: [];
    return ['site_title'=>(string)($raw['site_title']??'The Project Courtyard'),'budget_currency'=>(string)($raw['budget_currency']??'MYR')];
}
function collection(PDO $db, bool $admin=false): array {
    $db->beginTransaction();
    try {
        $islands=$db->query('SELECT id,name,kind,x,y,scale'.($admin?',budget':'').' FROM court_islands ORDER BY id')->fetchAll();
        $roads=$db->query('SELECT id,name,start_id,end_id'.($admin?',budget':'').' FROM court_roads ORDER BY id')->fetchAll();
        $projects=$db->query('SELECT id,island_id,landmark,title,description,link,code_link'.($admin?',budget':'').' FROM court_projects ORDER BY id')->fetchAll();
        $groups=[];
        foreach($db->query('SELECT id,project_id,asset,caption FROM court_media ORDER BY id') as $m){
            $groups[$m['project_id']][]=['id'=>(int)$m['id'],'src'=>$m['asset']?:('api.php?image='.(int)$m['id']),'caption'=>$m['caption']];
        }
        foreach($projects as &$p) $p['media']=$groups[$p['id']]??[];
        unset($p); $db->commit();
    } catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
    return compact('islands','roads','projects')+['settings'=>settings()];
}
