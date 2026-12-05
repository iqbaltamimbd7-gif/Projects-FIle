<?php
declare(strict_types=1);
const KINDS=['web','graphics','print','photo','packaging'];
const PLACES=['','sayma','bella','seo','market','transit','oldtown'];
function field(string $name,int $max,bool $required=false): string {
    $v=$_POST[$name]??''; if(!is_string($v))problem(422,'Invalid '.$name.'.');
    $v=trim($v);if(($required && $v==='') || preg_match('//u',$v)!==1 || preg_match_all('/./us',$v)>$max)problem(422,'Check the '.$name.' field.');
    return $v;
}
function number(string $key,float $min,float $max): float {
    $v=filter_var($_POST[$key]??null,FILTER_VALIDATE_FLOAT);
    if($v===false||!is_finite($v)||$v<$min||$v>$max)problem(422,'Check the '.$key.' range.');
    return round($v,2);
}
function ident($v): int {
    $v=filter_var($v,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>4294967295]]);
    if($v===false)problem(422,'Select an existing record.');return $v;
}
function budget(){
    if(($_POST['budget']??'')==='')return null;
    $value=field('budget',16);if(!preg_match('/^\d{1,12}(\.\d{1,2})?$/D',$value))problem(422,'Enter a nonnegative budget with up to two decimal places.');
    return $value;
}
function uploadedImages(): array {
    $f=$_FILES['images']??null;if(!$f)return [];
    if(!is_array($f['error'])||count($f['error'])>8)problem(422,'Choose up to eight images per save.');
    $files=[];
    foreach($f['error'] as $k=>$e){
        if($e===UPLOAD_ERR_NO_FILE)continue;
        if($e!==UPLOAD_ERR_OK||$f['size'][$k]>5000000||!is_uploaded_file($f['tmp_name'][$k]))problem(422,'Upload failed. Maximum 5 MB per image; check the host upload limit.');
        $path=$f['tmp_name'][$k];$mime=(new finfo(FILEINFO_MIME_TYPE))->file($path);
        if(!in_array($mime,['image/jpeg','image/png','image/webp'],true)||!@getimagesize($path))problem(422,'Choose a valid JPEG, PNG or WebP image.');
        $files[]=[$mime,$path];
    }
    return $files;
}
function saveRecord(PDO $db,string $entity,string $action): array {
    $tables=['islands'=>'court_islands','roads'=>'court_roads','projects'=>'court_projects'];
    if(!isset($tables[$entity]))problem(422,'Unknown record type.');
    $table=$tables[$entity];$id=($_POST['id']??'')===''?null:ident($_POST['id']);
    $db->beginTransaction();
    try {
        if($id!==null&&!stmt($db,"SELECT id FROM $table WHERE id=? FOR UPDATE",[$id])->fetchColumn())problem(404,'Record no longer exists.');
        if($action==='delete'){
            if(!$id)problem(422,'Select a record.');
            if($entity==='islands' && stmt($db,'SELECT EXISTS(SELECT 1 FROM court_roads WHERE start_id=? OR end_id=?) OR EXISTS(SELECT 1 FROM court_projects WHERE island_id=?)',[$id,$id,$id])->fetchColumn())problem(409,'Move or remove the attached projects and roads before deleting this island.');
            stmt($db,"DELETE FROM $table WHERE id=?",[$id]);$db->commit();return ['deleted'=>$id];
        }
        $values=['budget'=>budget()];$uploads=[];
        if($entity==='islands'){
            $kind=field('kind',20,true);if(!in_array($kind,KINDS,true))problem(422,'Choose an island design.');
            $values+=['name'=>field('name',90,true),'kind'=>$kind,'x'=>number('x',-2000,2000),'y'=>number('y',-2000,2000),'scale'=>number('scale',0.65,3)];
            if($id && $kind!=='web')stmt($db,"UPDATE court_projects SET landmark='' WHERE island_id=?",[$id]);
        }elseif($entity==='roads'){
            $a=ident($_POST['start_id']??null);$b=ident($_POST['end_id']??null);
            if($a===$b)problem(422,'Choose two different islands.');
            $pair=min($a,$b).'-'.max($a,$b);
            if(stmt($db,'SELECT id FROM court_roads WHERE pair_key=? AND id<>?',[$pair,$id??0])->fetchColumn())problem(409,'A road already connects these islands. Edit its name or choose a different pair.');
            $values+=['name'=>field('name',90,true),'start_id'=>$a,'end_id'=>$b,'pair_key'=>$pair];
        }else{
            $island=ident($_POST['island_id']??null);$kind=stmt($db,'SELECT kind FROM court_islands WHERE id=? FOR UPDATE',[$island])->fetchColumn();
            if(!$kind)problem(422,'Choose an existing island.');
            $land=field('landmark',20);if(!in_array($land,PLACES,true)||($land!==''&&$kind!=='web'))problem(422,'Choose a building on the web island.');
            $url=field('link',2048);if($url!==''&&(!filter_var($url,FILTER_VALIDATE_URL)||!in_array(strtolower((string)parse_url($url,PHP_URL_SCHEME)),['http','https'],true)))problem(422,'Use a full http or https project link.');
            $values+=['island_id'=>$island,'landmark'=>$land,'title'=>field('title',120,true),'description'=>field('description',12000),'link'=>$url];
            $uploads=uploadedImages();
        }
        $columns=array_keys($values);
        if($id===null){
            stmt($db,"INSERT INTO $table (".implode(',',$columns).') VALUES('.implode(',',array_fill(0,count($columns),'?')).')',array_values($values));
            $id=(int)$db->lastInsertId();
        }else{
            stmt($db,"UPDATE $table SET ".implode('=?,',$columns).'=? WHERE id=?',array_merge(array_values($values),[$id]));
        }
        if($entity==='projects'){
            foreach((array)($_POST['remove_media']??[]) as $mediaId)stmt($db,'DELETE FROM court_media WHERE project_id=? AND id=?',[$id,ident($mediaId)]);
            foreach($uploads as [$mime,$path])stmt($db,'INSERT INTO court_media(project_id,mime,content) VALUES(?,?,?)',[$id,$mime,file_get_contents($path)]);
        }
        $db->commit();return ['saved'=>$id];
    } catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
}
