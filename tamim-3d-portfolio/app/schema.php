<?php
declare(strict_types=1);
function installed(PDO $db): bool {
    try {return (bool)$db->query("SELECT 1 FROM court_schema WHERE version=1")->fetchColumn();}
    catch(PDOException $e){if(($e->errorInfo[1]??0)==1146)return false;throw $e;}
}
function initialize(PDO $db,string $name): void {
    if(installed($db))return;
    $lock='courtyard:'.substr(hash('sha256',$name),0,45);
    if(!(int)stmt($db,'SELECT GET_LOCK(?,20)',[$lock])->fetchColumn())problem(503,'Initial setup is running. Refresh shortly.');
    $engine=' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    try {
        if(installed($db))return;
        $db->exec('CREATE TABLE IF NOT EXISTS court_schema(version INT PRIMARY KEY)'.$engine);
        $db->exec('CREATE TABLE IF NOT EXISTS court_islands(id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,name VARCHAR(90) NOT NULL,kind VARCHAR(20) NOT NULL,x DECIMAL(8,2) NOT NULL,y DECIMAL(8,2) NOT NULL,scale DECIMAL(4,2) NOT NULL,budget DECIMAL(14,2) NULL)'.$engine);
        $db->exec('CREATE TABLE IF NOT EXISTS court_roads(id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,name VARCHAR(90) NOT NULL,start_id INT UNSIGNED NOT NULL,end_id INT UNSIGNED NOT NULL,pair_key VARCHAR(32) NOT NULL UNIQUE,budget DECIMAL(14,2) NULL,FOREIGN KEY(start_id) REFERENCES court_islands(id), FOREIGN KEY(end_id) REFERENCES court_islands(id))'.$engine);
        $db->exec("CREATE TABLE IF NOT EXISTS court_projects(id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,island_id INT UNSIGNED NOT NULL,landmark VARCHAR(20) NOT NULL DEFAULT '',title VARCHAR(120) NOT NULL,description TEXT NOT NULL,link VARCHAR(2048) NOT NULL DEFAULT '',code_link VARCHAR(2048) NOT NULL DEFAULT '',budget DECIMAL(14,2) NULL,FOREIGN KEY(island_id) REFERENCES court_islands(id))".$engine);
        $db->exec("CREATE TABLE IF NOT EXISTS court_media(id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,project_id INT UNSIGNED NOT NULL,asset VARCHAR(180) NOT NULL DEFAULT '',caption VARCHAR(600) NOT NULL DEFAULT '',mime VARCHAR(32) NULL,content MEDIUMBLOB NULL,FOREIGN KEY(project_id) REFERENCES court_projects(id) ON DELETE CASCADE)".$engine);
        $seed=json_decode(file_get_contents(dirname(__DIR__).'/assets/collection.json'),true,512,JSON_THROW_ON_ERROR);
        $db->beginTransaction();
        foreach($seed['islands'] as $s)stmt($db,'INSERT INTO court_islands(id,name,kind,x,y,scale) VALUES(?,?,?,?,?,?)',[$s['id'],$s['name'],$s['kind'],$s['x'],$s['y'],$s['scale']]);
        foreach($seed['roads'] as $r)stmt($db,'INSERT INTO court_roads(id,name,start_id,end_id,pair_key) VALUES(?,?,?,?,?)',[$r['id'],$r['name'],$r['start_id'],$r['end_id'],min($r['start_id'],$r['end_id']).'-'.max($r['start_id'],$r['end_id'])]);
        foreach($seed['projects'] as $p){
            stmt($db,'INSERT INTO court_projects(id,island_id,landmark,title,description,link) VALUES(?,?,?,?,?,?)',[$p['id'],$p['island_id'],$p['landmark'],$p['title'],$p['description'],$p['link']]);
            foreach($p['media'] as $m)stmt($db,'INSERT INTO court_media(id,project_id,asset,caption) VALUES(?,?,?,?)',[$m['id'],$p['id'],$m['src'],$m['caption']]);
        }
        importPreviousProjects($db);
        $db->exec('INSERT INTO court_schema(version) VALUES(1)');
        $db->commit();
    } catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
    finally {stmt($db,'SELECT RELEASE_LOCK(?)',[$lock]);}
}
function importPreviousProjects(PDO $db): void {
    $file=dirname(__DIR__).'/portfolio-data/projects.json';if(!is_file($file))return;
    $entries=json_decode(file_get_contents($file),true,512,JSON_THROW_ON_ERROR);
    if(!is_array($entries))throw new RuntimeException('Invalid legacy project file');
    foreach($entries as $p){
        $location=$p['location']??''; $graphics=$location==='graphics';
        if(empty($p['title']))continue;
        $link=trim($p['link']??'');
        if(!preg_match('~^https?://~i',$link))$link='';
        stmt($db,'INSERT INTO court_projects(island_id,landmark,title,description,link) VALUES(?,?,?,?,?)',[$graphics?2:1,$graphics?'':$location,$p['title'],$p['description']??'',$link]);
        $id=(int)$db->lastInsertId();
        if(preg_match('~^data:image/(jpeg|png|webp);base64,(.+)$~s',$p['image']??'',$parts)){
            $bin=base64_decode($parts[2],true);$mime=$bin?(new finfo(FILEINFO_MIME_TYPE))->buffer($bin):'';
            if($mime==='image/'.$parts[1] && strlen($bin)<=5000000)stmt($db,'INSERT INTO court_media(project_id,mime,content) VALUES(?,?,?)',[$id,$mime,$bin]);
        }
    }
}
