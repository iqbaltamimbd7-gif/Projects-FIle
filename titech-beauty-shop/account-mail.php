<?php
require_once __DIR__.'/titech-bootstrap.php';
function titech_setting(PDO $pdo,string $key,string $default=''): string { $s=$pdo->prepare('SELECT setting_value FROM store_settings WHERE setting_key=?');$s->execute([$key]);$v=$s->fetchColumn();return $v===false?$default:(string)$v; }
function titech_secret_key(array $config): string {
 $keyFile='/home/titechin/src/titech-mail.key';
 if(is_file($keyFile)){ $k=trim((string)file_get_contents($keyFile)); if(strlen($k)>=32)return hash('sha256',$k,true); }
 // Fallback works until the owner installs the dedicated key file from README.
 return hash('sha256',(string)($config['db_pass']??'').'|TITECH-OTP-ENCRYPTION-KEY',true);
}
function titech_decrypt_smtp(string $cipher,array $config): string {
 if($cipher==='')return '';$raw=base64_decode($cipher,true);if($raw===false||strlen($raw)<29)return '';
 $iv=substr($raw,0,12);$tag=substr($raw,12,16);$data=substr($raw,28);
 $plain=openssl_decrypt($data,'aes-256-gcm',titech_secret_key($config),OPENSSL_RAW_DATA,$iv,$tag);
 return $plain===false?'':$plain;
}
function titech_smtp_send(PDO $pdo,array $config,string $to,string $subject,string $html): bool {
 $host=titech_setting($pdo,'smtp_host');$port=(int)titech_setting($pdo,'smtp_port','587');$enc=titech_setting($pdo,'smtp_encryption','tls');$user=titech_setting($pdo,'smtp_username');$pass=titech_decrypt_smtp(titech_setting($pdo,'smtp_password_enc'),$config);$from=titech_setting($pdo,'smtp_from_email');$fromName=titech_setting($pdo,'smtp_from_name','TITECH Beauty');
 if(titech_setting($pdo,'smtp_enabled','0')!=='1'||!$host||!$from||!$user||!$pass)throw new RuntimeException('SMTP is not configured or enabled in Admin Panel.');
 $remote=($enc==='ssl'?'ssl://':'').$host.':'.$port;$errno=0;$errstr='';$fp=stream_socket_client($remote,$errno,$errstr,15,STREAM_CLIENT_CONNECT);
 if(!$fp)throw new RuntimeException('SMTP connection failed: '.$errstr);stream_set_timeout($fp,15);
 $read=function()use($fp){$r='';while(($line=fgets($fp,515))!==false){$r.=$line;if(strlen($line)<4||$line[3]===' ')break;}return $r;};
 $cmd=function(string $line,array $ok)use($fp,$read){fwrite($fp,$line."\r\n");$r=$read();$code=(int)substr($r,0,3);if(!in_array($code,$ok,true))throw new RuntimeException('SMTP rejected command: '.trim($r));return $r;};
 try{$g=$read();if((int)substr($g,0,3)!==220)throw new RuntimeException('SMTP greeting failed.');$cmd('EHLO titechinc.com',[250]);if($enc==='tls'){$cmd('STARTTLS',[220]);if(!stream_socket_enable_crypto($fp,true,STREAM_CRYPTO_METHOD_TLS_CLIENT))throw new RuntimeException('SMTP TLS negotiation failed.');$cmd('EHLO titechinc.com',[250]);}$cmd('AUTH LOGIN',[334]);$cmd(base64_encode($user),[334]);$cmd(base64_encode($pass),[235]);$cmd('MAIL FROM:<'.$from.'>',[250]);$cmd('RCPT TO:<'.$to.'>',[250,251]);$cmd('DATA',[354]);
 $safeSubject='=?UTF-8?B?'.base64_encode($subject).'?=';$body="MIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n";
 $body.='From: '.mb_encode_mimeheader($fromName,'UTF-8').' <'.$from.'>'."\r\nTo: <{$to}>\r\nSubject: {$safeSubject}\r\n";$body.="Date: ".date(DATE_RFC2822)."\r\n\r\n".$html;
 $body=preg_replace('/\r?\n\.\./',"\r\n..",$body);fwrite($fp,$body."\r\n.\r\n");$r=$read();if((int)substr($r,0,3)!==250)throw new RuntimeException('SMTP message rejected: '.trim($r));$cmd('QUIT',[221]);fclose($fp);return true;
 }catch(Throwable $e){fwrite($fp,"QUIT\r\n");fclose($fp);throw $e;}
}
function titech_send_otp(PDO $pdo,array $config,int $customerId,string $email,string $purpose): void {
 $otp=(string)random_int(100000,999999);$mins=max(3,min(30,(int)titech_setting($pdo,'otp_expiry_minutes','10')));
 $pdo->prepare('UPDATE customer_otps SET consumed_at=NOW() WHERE customer_id=? AND purpose=? AND consumed_at IS NULL')->execute([$customerId,$purpose]);
 $pdo->prepare('INSERT INTO customer_otps(customer_id,purpose,otp_hash,expires_at) VALUES(?,?,?,DATE_ADD(NOW(),INTERVAL ? MINUTE))')->execute([$customerId,$purpose,password_hash($otp,PASSWORD_DEFAULT),$mins]);
 $title=$purpose==='verify_email'?'Verify your TITECH Beauty account':'Reset your TITECH Beauty password';
 $html='<div style="font-family:Arial;background:#11131a;color:#f7f5ff;padding:32px;border-radius:16px"><h2 style="color:#d9c4ff">TITECH BEAUTY</h2><p>'.$title.'</p><div style="font-size:34px;letter-spacing:12px;font-weight:bold;padding:18px;color:#fff">'.$otp.'</div><p>This code expires in '.$mins.' minutes. Do not share it.</p></div>';
 titech_smtp_send($pdo,$config,$email,$title.' — OTP '.$otp,$html);
}
