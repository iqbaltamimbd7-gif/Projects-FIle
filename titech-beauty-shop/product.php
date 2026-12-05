<?php
require __DIR__.'/titech-bootstrap.php';
$id=(int)($_GET['id']??0);
$stmt=$pdo->prepare("SELECT * FROM products WHERE id=? AND is_active=1");
$stmt->execute([$id]); $p=$stmt->fetch(PDO::FETCH_ASSOC);
if(!$p){http_response_code(404);exit('Product not found');}
$stock=(int)$p['stock']; $image=trim((string)($p['image_url']??'')); if($image==='')$image='uploads/products/p001.svg';
$rel=$pdo->prepare("SELECT id,name,price,image_url FROM products WHERE is_active=1 AND category=? AND id<>? ORDER BY id DESC LIMIT 4");
$rel->execute([$p['category'],$id]); $related=$rel->fetchAll(PDO::FETCH_ASSOC);
?>
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?=h($p['name'])?> | TITECH Beauty</title><meta name="theme-color" content="#171122"><link rel="icon" href="favicon.svg" type="image/svg+xml">
<style>
:root{--ink:#171122;--purple:#8734bd;--pink:#d85bc7;--gold:#d9b77c;--line:#e9e2ef;--paper:#faf8fc}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:#21192c;font:15px/1.55 Inter,Arial,sans-serif}a{color:inherit;text-decoration:none}
.topline{background:#100c18;color:#eee5f8;text-align:center;padding:9px;font-size:11px;letter-spacing:.7px}.topline b{color:#e8c88e}
header{background:#171122;color:#fff;border-bottom:1px solid #4d3562}.head{max-width:1320px;margin:auto;padding:18px 4vw;display:flex;justify-content:space-between;align-items:center;gap:20px}.brand{font:25px Georgia,serif;letter-spacing:1px}.brand span{color:#e4a6ed}.head-links{display:flex;gap:22px;font-size:13px;color:#e7dff0}.head-links a:hover{color:#e8c88e}
.container{max-width:1320px;margin:auto;padding:26px 4vw 70px}.crumb{font-size:12px;color:#82788e;margin:5px 0 24px}.crumb a{color:#8734bd}
.layout{display:grid;grid-template-columns:minmax(0,1.06fr) minmax(350px,.94fr);gap:clamp(28px,5vw,72px);align-items:start}
.gallery{position:relative;background:linear-gradient(145deg,#fff,#f3edf9);border:1px solid #e9e1f0;border-radius:22px;min-height:530px;display:grid;place-items:center;overflow:hidden;box-shadow:0 18px 50px #2d1a4010}
.gallery:before{content:"";position:absolute;width:70%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#fff 0%,#fff0 70%)}.gallery img{position:relative;width:100%;height:530px;object-fit:contain;padding:28px;transition:transform .4s}.gallery:hover img{transform:scale(1.035)}
.image-label{position:absolute;z-index:1;top:18px;left:18px;background:#fff;color:#7931a6;border:1px solid #eadcf3;border-radius:30px;padding:7px 13px;font-size:10px;letter-spacing:1px;font-weight:700}
.info{padding:15px 0}.eyebrow{color:#8b3ab2;font-size:11px;letter-spacing:1.6px;text-transform:uppercase;font-weight:700}.info h1{font:clamp(30px,3vw,43px)/1.12 Georgia,serif;color:#21152e;margin:15px 0}.rating{color:#b18436;font-size:13px;margin-bottom:18px}.rating span{color:#8c8295;margin-left:8px}
.price-row{display:flex;align-items:baseline;gap:13px;padding:18px 0;border-block:1px solid var(--line)}.price{font-size:30px;font-weight:700;color:#7c2ca9}.price-note{font-size:11px;color:#93899d}.description{color:#62586e;font-size:14px;line-height:1.8;margin:22px 0}
.stock{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:<?= $stock>0 ? '#287b55' : '#b23b4b' ?>;background:<?= $stock>0 ? '#eaf6ef' : '#fff0f1' ?>;padding:8px 12px;border-radius:30px}
.buy{margin-top:22px;padding:18px;background:#fff;border:1px solid var(--line);border-radius:16px;box-shadow:0 8px 28px #2c1a3c08}.buy label{display:block;font-size:12px;color:#70657e;font-weight:700;margin-bottom:9px}.buy-row{display:flex;gap:12px;align-items:center}
.qty{display:flex;border:1px solid #ded3e8;border-radius:10px;height:49px;overflow:hidden}.qty button{width:37px;border:0;background:#f7f2fa;color:#69308a;font-size:19px;cursor:pointer}.qty input{width:42px;text-align:center;border:0;outline:0;font-size:15px}
.add{height:49px;flex:1;border:0;border-radius:10px;background:linear-gradient(105deg,#7d2ca9,#c34dbb);color:#fff;font-size:12px;font-weight:800;letter-spacing:1px;cursor:pointer;box-shadow:0 8px 20px #9b43b52b;transition:.2s}.add:hover{transform:translateY(-2px);filter:brightness(1.08)}.add:disabled{opacity:.45;cursor:not-allowed}
.benefits{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-top:18px}.benefit{background:#fff;border:1px solid var(--line);border-radius:12px;padding:13px 7px;text-align:center;font-size:10px;color:#6f647d}.benefit b{display:block;font-size:17px;color:#8536a9;margin-bottom:4px}
.details{margin-top:25px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px}.details h2{font:22px Georgia;margin:0 0 10px}.details p{font-size:13px;color:#71677d;line-height:1.8;margin:0}
.related{margin-top:55px}.related h2{font:28px Georgia;margin-bottom:20px}.related-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.related-card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:11px;transition:.2s}.related-card:hover{transform:translateY(-4px);box-shadow:0 12px 28px #30184013}.related-card img{width:100%;aspect-ratio:1;object-fit:contain;background:#f7f3fa;border-radius:10px}.related-card h3{font:16px Georgia;margin:10px 2px 5px}.related-card p{margin:0 2px;color:#8130a9;font-weight:700}
footer{background:#171122;color:#c8bbd7;text-align:center;padding:30px;font-size:11px}footer b{color:#e8c88e}
@media(max-width:850px){.layout{grid-template-columns:1fr;gap:24px}.gallery{min-height:400px}.gallery img{height:400px}.related-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.head{padding:15px 4vw}.brand{font-size:20px}.head-links{gap:12px;font-size:11px}.container{padding-top:18px}.gallery{min-height:330px;border-radius:16px}.gallery img{height:330px;padding:15px}.info h1{font-size:31px}.price{font-size:27px}.benefits{gap:6px}.benefit{font-size:9px;padding:11px 5px}.buy{padding:13px}.buy-row{gap:8px}}

.cart-toast{position:fixed;right:22px;bottom:22px;z-index:9999;width:min(390px,calc(100vw - 28px));background:#21172e;color:#fff;border:1px solid #c38be0;border-radius:17px;padding:20px;box-shadow:0 20px 65px #140c1f66;transform:translateY(18px);opacity:0;visibility:hidden;transition:.25s}
.cart-toast.show{transform:translateY(0);opacity:1;visibility:visible}.cart-toast h3{font:22px Georgia;margin:0 0 8px;color:#f1d9ff}.cart-toast p{color:#d6c8e2;font-size:13px}.cart-toast .actions{display:flex;gap:9px;margin-top:14px}.cart-toast a,.cart-toast button{flex:1;text-align:center;border-radius:9px;padding:11px;border:1px solid #c28ce0;background:#913cb9;color:#fff;font-weight:700;font-size:11px;cursor:pointer}.cart-toast button{background:transparent;color:#eadcf6}
</style></head><body>
<div class="topline">TITECH BEAUTY ✦ BEAUTY · CARE · CONFIDENCE ✦ CURATED FOR YOU</div>
<header><div class="head"><a class="brand" href="index.php">TRI <span>TITECH BEAUTY</span></a><nav class="head-links"><a href="index.php">← Continue Shopping</a><a href="account.php">My Account</a></nav></div></header>
<main class="container"><div class="crumb"><a href="index.php">Home</a> / <a href="index.php#collection">Shop</a> / <?=h($p['category'])?> / <?=h($p['name'])?></div>
<div class="layout"><div class="gallery"><span class="image-label">TITECH BEAUTY EDIT</span><img src="<?=h($image)?>" alt="<?=h($p['name'])?>" onerror="this.onerror=null;this.src='uploads/products/p001.svg';"></div>
<section class="info"><div class="eyebrow"><?=h($p['category'])?></div><h1><?=h($p['name'])?></h1><div class="rating">★★★★★ <span>Beauty essential · Carefully selected</span></div>
<div class="price-row"><div class="price">RM <?=number_format((float)$p['price'],2)?></div><div class="price-note">Inclusive of applicable taxes</div></div>
<div class="description"><?=nl2br(h($p['description']?:'A carefully selected beauty essential from TITECH Beauty.'))?></div>
<div class="stock"><?=$stock>0?'In Stock · '.$stock.' available':'Currently Unavailable'?></div>
<form class="buy" id="product-add-form" method="post" action="cart.php"><input type="hidden" name="action" value="add"><input type="hidden" name="product_id" value="<?=(int)$p['id']?>"><label for="quantity">SELECT QUANTITY</label>
<div class="buy-row"><div class="qty"><button type="button" id="minus">−</button><input id="quantity" type="number" name="quantity" value="1" min="1" max="<?=max(1,$stock)?>" <?=$stock<1?'disabled':''?>><button type="button" id="plus">+</button></div><button class="add" type="submit" <?=$stock<1?'disabled':''?>><?=$stock>0?'ADD TO BAG →':'OUT OF STOCK'?></button></div></form>
<div class="benefits"><div class="benefit"><b>✧</b>Curated Beauty</div><div class="benefit"><b>♢</b>Secure Checkout</div><div class="benefit"><b>♡</b>Customer Care</div></div>
<div class="details"><h2>Product Details</h2><p><?=nl2br(h($p['description']?:'Discover this beauty essential, selected for your everyday care routine.'))?></p></div></section></div>
<?php if($related): ?><section class="related"><h2>You May Also Like</h2><div class="related-grid"><?php foreach($related as $item): ?><a class="related-card" href="product.php?id=<?=(int)$item['id']?>"><img src="<?=h($item['image_url']?:'uploads/products/p001.svg')?>" alt="<?=h($item['name'])?>" loading="lazy"><h3><?=h($item['name'])?></h3><p>RM <?=number_format((float)$item['price'],2)?></p></a><?php endforeach; ?></div></section><?php endif; ?>
</main><footer><b>TITECH BEAUTY</b> · BEAUTY · CARE · CONFIDENCE</footer>
<script>(()=>{const q=document.getElementById('quantity');if(!q)return;document.getElementById('minus').onclick=()=>q.value=Math.max(+q.min,(+q.value||1)-1);document.getElementById('plus').onclick=()=>q.value=Math.min(+q.max,(+q.value||1)+1)})();</script>

<div class="cart-toast" id="cart-toast" role="status" aria-live="polite">
<h3>Added to your bag</h3><p id="cart-toast-message">Your product has been added successfully.</p>
<div class="actions"><button type="button" id="cart-toast-close">Continue Shopping</button><a href="cart.php">View Bag</a></div></div>
<script>
(()=>{const form=document.getElementById('product-add-form'),box=document.getElementById('cart-toast'),msg=document.getElementById('cart-toast-message'),close=document.getElementById('cart-toast-close');if(!form)return;
form.addEventListener('submit',async ev=>{ev.preventDefault();const btn=form.querySelector('button[type="submit"]');btn.disabled=true;try{const res=await fetch('cart.php',{method:'POST',body:new FormData(form),headers:{'X-Requested-With':'XMLHttpRequest','Accept':'application/json'}});const data=await res.json();if(!res.ok||!data.success)throw new Error(data.message||'Could not add this product.');msg.textContent='Added successfully · '+(data.count||0)+' item(s) in your bag · Total RM '+(data.total||'0.00');box.classList.add('show');}catch(err){msg.textContent=err.message||'Please try again.';box.classList.add('show');}finally{btn.disabled=false;}});
close.addEventListener('click',()=>box.classList.remove('show'));
})();
</script>
<script src="titech-effects.js?v=20261110" defer></script></body></html>