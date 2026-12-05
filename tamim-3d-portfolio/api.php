<?php
declare(strict_types=1);
require __DIR__.'/app/bootstrap.php';
if($_SERVER['REQUEST_METHOD']!=='GET'){header('Allow: GET');problem(405,'This endpoint is read-only.');}
$config=cfg();
if(($config['database']??'')==='' && !isset($_GET['image'])){
    $sample=json_decode(file_get_contents(__DIR__.'/assets/collection.json'),true,512,JSON_THROW_ON_ERROR);
    respond($sample+['settings'=>settings()]);
}
$db=db();
if(isset($_GET['image'])){
    $image=stmt($db,'SELECT mime,content FROM court_media WHERE id=? AND content IS NOT NULL',[(int)$_GET['image']])->fetch();
    if(!$image)problem(404,'Image unavailable.');
    header('Content-Type: '.$image['mime']);header('X-Content-Type-Options: nosniff');header('Cache-Control: public,max-age=86400');echo $image['content'];exit;
}
respond(collection($db));
