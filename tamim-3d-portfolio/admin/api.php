<?php
declare(strict_types=1);
require dirname(__DIR__).'/app/bootstrap.php';
header('Cache-Control: no-store');
session_name('court_admin');
$path=rtrim(str_replace('\\','/',dirname($_SERVER['SCRIPT_NAME'])),'/').'/';
session_set_cookie_params(['lifetime'=>0,'path'=>$path,'httponly'=>true,'samesite'=>'Strict','secure'=>isset($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off']);
ini_set('session.use_strict_mode','1');
if(!session_start())problem(503,'PHP could not open its session storage. Check the host session.save_path.');
$protected=!empty(cfg()['use_directory_privacy']) && isset($_SERVER['REMOTE_USER']) && $_SERVER['REMOTE_USER']!=='';
if(isset($_SESSION['seen'])&&time()-$_SESSION['seen']>3600)$_SESSION=[];
if($protected)$_SESSION['admin']=(string)$_SERVER['REMOTE_USER'];
$authenticated=!empty($_SESSION['admin']);
$_SESSION['token']??=bin2hex(random_bytes(32));
$action=$_GET['action']??'session';
$method=$_SERVER['REQUEST_METHOD'];
if($method==='GET'){
    if($action==='session')respond(['authenticated'=>$authenticated,'token'=>$_SESSION['token'],'directory_login'=>$protected]);
    if(!$authenticated)problem(401,'Sign in to continue.');
    $_SESSION['seen']=time();session_write_close();
    if($action==='data')respond(collection(db(),true));
    problem(404,'Unknown action.');
}
if($method!=='POST')problem(405,'Method unavailable.');
if(!hash_equals($_SESSION['token'],(string)($_SERVER['HTTP_X_COURT_TOKEN']??'')))problem(403,'Session expired. Reload the admin page.');
if($action==='login'){
    $c=cfg();$plain=(string)($c['admin_password']??'');$hash=(string)($c['admin_password_hash']??'');
    if($plain===''&&$hash==='')problem(503,'Set an admin password in config.php or enable Directory Privacy for /admin/.');
    $key=hash('sha256',__DIR__.'|'.($_SERVER['REMOTE_ADDR']??'local'));
    $fp=fopen(sys_get_temp_dir().'/court-auth-'.$key,'c+');if(!$fp||!flock($fp,LOCK_EX))problem(503,'Login unavailable.');
    $attempt=json_decode(stream_get_contents($fp),true)?:[0,0];
    if(time()-$attempt[0]>=600)$attempt=[time(),0];
    if($attempt[1]>=10)problem(429,'Too many sign-in attempts. Try again in ten minutes.');
    $pass=is_string($_POST['password']??null)?$_POST['password']:'';
    $ok=($hash!==''?password_verify($pass,$hash):hash_equals($plain,$pass)) && hash_equals((string)$c['admin_username'],(string)($_POST['username']??''));
    $attempt=$ok?[time(),0]:[$attempt[0],$attempt[1]+1];
    rewind($fp);ftruncate($fp,0);fwrite($fp,json_encode($attempt));fflush($fp);flock($fp,LOCK_UN);fclose($fp);
    if(!$ok)problem(401,'Incorrect username or password.');
    session_regenerate_id(true);$_SESSION['admin']=$c['admin_username'];$_SESSION['seen']=time();$_SESSION['token']=bin2hex(random_bytes(32));
    respond(['authenticated'=>true,'token'=>$_SESSION['token']]);
}
if(!$authenticated)problem(401,'Sign in to continue.');
if($action==='logout'){$_SESSION=[];session_destroy();respond(['signed_out'=>true]);}
if(!in_array($action,['save','delete'],true))problem(404,'Unknown action.');
$_SESSION['seen']=time();session_write_close();
require dirname(__DIR__).'/app/editor.php';
respond(saveRecord(db(),(string)($_POST['entity']??''),$action));
