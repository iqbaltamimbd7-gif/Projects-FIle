<?php
declare(strict_types=1);
require_once __DIR__ . '/titech-bootstrap.php';

$category = trim((string)($_GET['category'] ?? ''));
$search = trim((string)($_GET['q'] ?? ''));
$categories = $pdo->query("SELECT DISTINCT category FROM products WHERE is_active=1 AND category IS NOT NULL AND category<>'' ORDER BY category")->fetchAll(PDO::FETCH_COLUMN);

$sql = "SELECT id,name,category,description,price,stock,image_url FROM products WHERE is_active=1";
$args = [];
if ($category !== '') { $sql .= " AND category=?"; $args[] = $category; }
if ($search !== '') { $sql .= " AND (name LIKE ? OR description LIKE ?)"; $args[] = "%$search%"; $args[] = "%$search%"; }
$sql .= " ORDER BY category,name";
$stmt = $pdo->prepare($sql);
$stmt->execute($args);
$products = $stmt->fetchAll();

$cartCount = 0;
foreach (($_SESSION['titech_cart'] ?? []) as $ci) $cartCount += (int)($ci['quantity'] ?? 0);
function e($v): string { return htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8'); }
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#090a09">
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="manifest" href="site.webmanifest">
<title>TITECH Beauty — Curated Beauty Essentials</title>
<style>
:root{--ink:#100d1b;--panel:#1a1528;--purple:#8b2be2;--pink:#e45acb;--lav:#d8c7ff;--gold:#e8c88e;--muted:#aaa2bd;--white:#fbf9ff}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#f7f5fb;color:#171323;font-family:Inter,Arial,sans-serif}a{color:inherit;text-decoration:none}
.announce{background:#0c0a13;color:#eee7fb;padding:9px 5vw;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:12px;letter-spacing:.2px}
.announce strong{color:#e8c88e}.site-header{position:sticky;top:0;z-index:50;background:#100d1bfa;color:#fff;border-bottom:1px solid #62418a;backdrop-filter:blur(16px)}
.header-main{max-width:1500px;margin:auto;padding:15px 4vw;display:grid;grid-template-columns:220px minmax(220px,1fr) auto;gap:28px;align-items:center}
.brand{font:30px Georgia,serif;letter-spacing:2px;color:#fff;line-height:1}.brand em{font-style:normal;color:#e77ae0}.brand small{display:block;font:10px Arial;letter-spacing:3px;color:#c9bbdf;margin-top:6px}
.searchbar{display:flex;background:#fff;border-radius:30px;overflow:hidden;border:2px solid #9c5bd2;max-width:650px;width:100%;margin:auto}.searchbar input{border:0;outline:0;padding:14px 19px;flex:1;min-width:0;font-size:14px}.searchbar button{border:0;background:linear-gradient(110deg,#8426c8,#dc55cf);color:white;padding:0 24px;font-size:18px;cursor:pointer}
.header-actions{display:flex;align-items:center;gap:20px;font-size:13px}.header-actions a:hover{color:#e77ae0}.header-actions .bag-link{border:1px solid #9e6ad2;border-radius:25px;padding:11px 15px}.bag-count{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#e64ed0;color:white;font-size:11px;margin-left:5px}
.nav{display:flex;justify-content:center;gap:0;background:linear-gradient(90deg,#38135c,#6c239b,#37144f);border-top:1px solid #5e3783;overflow-x:auto;white-space:nowrap}.nav a{padding:14px 25px;color:#fff;font-size:13px;border-right:1px solid #ffffff18}.nav a:hover,.nav a.active{background:#a336d5}
.hero-banner{position:relative;max-width:1600px;margin:0 auto;overflow:hidden;background:#160c2c;line-height:0}.hero-banner img{display:block;width:100%;height:auto;max-height:360px;object-fit:cover;object-position:center}.hero-cta{display:none}
.section-wrap{max-width:1500px;margin:auto;padding:20px 4vw 24px}.section-title{display:flex;align-items:center;justify-content:space-between;gap:15px;margin:4px 0 20px}.section-title h2{font:30px Georgia,serif;margin:0;color:#211532}.section-title a{color:#8b2be2;font-size:13px;font-weight:bold}
.category-grid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:9px}.category-tile{display:flex;align-items:center;justify-content:center;min-height:72px;padding:10px 6px;text-align:center;background:#fff;border:1px solid #e8e1f1;border-radius:13px;box-shadow:0 4px 14px #24123b09;font-weight:700;font-size:12px;transition:.22s}.category-tile:hover{transform:translateY(-3px);border-color:#b15cdb;box-shadow:0 8px 18px #7c2cb51a;color:#8524c8}.category-tile span{display:block;font-size:19px;margin-bottom:5px}
.service-strip{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:14px}.service-card{padding:11px 13px;background:linear-gradient(120deg,#eee4ff,#fce7f7);border:1px solid #e3d4f2;border-radius:12px;color:#291a3e}.service-card b{display:block;font-size:13px;margin-bottom:3px}.service-card small{color:#675a78;font-size:11px}
.shop-wrap{max-width:1500px;margin:auto;padding:24px 4vw 75px}.toolbar{display:flex;gap:10px;flex-wrap:wrap;margin:20px 0}.toolbar input,.toolbar select{min-width:180px;background:#fff;color:#241a31;border:1px solid #ded4e9;border-radius:10px;padding:13px 14px}.toolbar button{border:0;border-radius:10px;background:linear-gradient(110deg,#8125c5,#d84dc5);color:#fff;padding:13px 22px;font-weight:bold;cursor:pointer}.categories{display:flex;gap:9px;flex-wrap:wrap;margin:15px 0 27px}.categories a{padding:9px 15px;background:#fff;border:1px solid #e5dcec;border-radius:30px;text-decoration:none;font-size:12px}.categories a:hover,.categories a.active{background:#8428c5;color:white;border-color:#8428c5}
.results-line{display:flex;justify-content:space-between;color:#786d87;font-size:13px;margin:15px 0}.product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}.product-card{min-width:0;background:#fff;border:1px solid #e9e2ef;padding:13px;border-radius:16px;transition:.25s;box-shadow:0 7px 25px #2b153b0b}.product-card:hover{transform:translateY(-6px);border-color:#bb7ce0;box-shadow:0 15px 35px #5d26751a}.product-image-link{display:block;overflow:hidden;background:#f7f3fa;border-radius:12px}.product-image{display:block;width:100%;aspect-ratio:1;object-fit:contain;background:#f7f3fa;transition:transform .4s}.product-card:hover .product-image{transform:scale(1.045)}.product-name{font:19px/1.2 Georgia,serif;margin:13px 0 7px;min-height:45px;color:#21172d}.product-name a{color:inherit;text-decoration:none}.product-name a:hover{color:#8125c5}.product-category{font-size:12px;color:#8b8295}.product-price{font-size:18px;color:#8125c5;margin:13px 0;font-weight:700}.product-actions{display:flex;gap:8px}.product-actions a,.product-actions button{display:inline-flex;justify-content:center;align-items:center;min-height:39px;padding:9px 11px;font-size:10px;text-decoration:none;border:1px solid #8b2be2;background:transparent;color:#8125c5;border-radius:9px;cursor:pointer}.product-actions button{background:linear-gradient(110deg,#8125c5,#d84dc5);color:#fff;font-weight:bold}.no-products{border:1px solid #e5dcec;background:#fff;padding:40px;color:#786d87;border-radius:14px}
.footer{background:#100d1b;color:#bcb1cf;padding:35px 5vw;text-align:center;font-size:12px}.footer strong{color:#e8c88e}
#titech-cart-popup{position:fixed;right:22px;bottom:22px;width:min(400px,calc(100vw - 28px));max-height:75vh;overflow:auto;background:#171123;color:#fff;border:1px solid #b17ade;padding:20px;z-index:99999;box-shadow:0 18px 65px #000b;border-radius:17px;transform:translateY(25px);opacity:0;visibility:hidden;pointer-events:none;transition:.3s}
#titech-cart-popup.show{transform:translateY(0);opacity:1;visibility:visible;pointer-events:auto}.cart-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.cart-head h3{font:20px Georgia;color:#e7c5ff;margin:0}.cart-close{background:none;border:0;color:#e7c5ff;font-size:25px;cursor:pointer}.cart-item{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #40334f}.cart-item img{width:60px;height:60px;object-fit:contain;background:#2b2138}.cart-item div{font-size:13px;line-height:1.5}.cart-total{color:#e7c5ff;font-weight:bold;margin:15px 0}.cart-buttons{display:flex;gap:9px;flex-wrap:wrap}.cart-buttons a,.cart-buttons button{padding:11px 13px;text-decoration:none;font-size:11px;font-weight:bold;border:1px solid #a86cdb;border-radius:9px;cursor:pointer}.checkout-btn{background:#9a35d0;color:#fff}.continue-btn{background:transparent;color:#e7c5ff}
#titech-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);opacity:0;visibility:hidden;background:#171123;border:1px solid #b17ade;color:#f2dfff;padding:12px 18px;z-index:100000;transition:.25s;font-size:13px;border-radius:10px}#titech-toast.show{opacity:1;visibility:visible;transform:translate(-50%,0)}
@media(max-width:1050px){.category-grid{grid-template-columns:repeat(4,1fr)}.product-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.header-main{grid-template-columns:180px 1fr auto;gap:12px}.nav a{padding:13px 17px}}
@media(max-width:700px){.announce{justify-content:center;text-align:center}.header-main{grid-template-columns:1fr auto;padding:13px 4vw;gap:10px}.brand{font-size:24px}.searchbar{grid-column:1/-1;grid-row:2}.header-actions{gap:12px;font-size:12px}.nav{justify-content:flex-start}.nav a{padding:12px 15px;font-size:12px}.hero-banner img{height:auto;max-height:none;object-fit:contain}.section-wrap,.shop-wrap{padding:18px 4vw 34px}.category-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.category-tile{min-height:64px;font-size:10px;padding:8px 4px}.category-tile span{font-size:17px}.service-strip{grid-template-columns:repeat(2,1fr);gap:7px}.service-card{padding:10px;font-size:11px}.product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.product-card{padding:8px;border-radius:12px}.product-name{font-size:16px;min-height:40px}.product-actions{flex-direction:column}.product-actions a,.product-actions button{width:100%}.toolbar input,.toolbar select{flex:1;min-width:120px}.section-title h2{font-size:24px}}
</style>
</head>
<body>
<div class="announce"><span>✦ <strong>Free Shipping</strong> on selected orders across Malaysia</span><span>Authentic Beauty · Secure Payment · Customer Care</span></div>
<header class="site-header">
<div class="header-main">
<a class="brand" href="index.php">TRI <em>TITECH Beauty</em><small>BEAUTY · CARE · CONFIDENCE</small></a>
<form class="searchbar" method="get" action="index.php"><input type="search" name="q" placeholder="Search for beauty products..." value="<?=e($search)?>"><button type="submit" aria-label="Search">⌕</button></form>
<div class="header-actions"><a href="<?= !empty($_SESSION['customer_id']) ? 'account.php' : 'login.php' ?>">Account</a><a class="bag-link" href="#" id="open-bag">Bag <span class="bag-count" id="bag-count"><?= (int)$cartCount ?></span></a></div>
</div>
<nav class="nav"><a class="active" href="index.php">⌂ Home</a><a href="#collection">Skincare</a><a href="#collection">Hair Care</a><a href="#collection">Body Care</a><a href="#collection">Makeup</a><a href="#collection">Health & Wellness</a><a href="#collection">Fragrance</a><a href="#categories">All Categories</a></nav>
</header>
<section class="hero-banner"><img src="uploads/titech-beauty-hero.png" alt="TITECH Beauty premium beauty collection"></section>
<section class="section-wrap" id="categories">
<div class="section-title"><h2>Shop by Category</h2><a href="#collection">Explore all →</a></div>
<div class="category-grid">
<a class="category-tile" href="#collection"><span>✧</span>Skincare</a><a class="category-tile" href="#collection"><span>♧</span>Hair Care</a><a class="category-tile" href="#collection"><span>❀</span>Body Care</a><a class="category-tile" href="#collection"><span>✦</span>Makeup</a><a class="category-tile" href="#collection"><span>☘</span>Health & Wellness</a><a class="category-tile" href="#collection"><span>♢</span>Fragrance</a><a class="category-tile" href="#collection"><span>♡</span>Accessories</a><a class="category-tile" href="#collection"><span>⋯</span>More</a>
</div>
<div class="service-strip"><div class="service-card"><b>🚚 Free Shipping</b><small>Across Malaysia on selected orders</small></div><div class="service-card"><b>🛡 Secure Payment</b><small>Safe and reliable checkout</small></div><div class="service-card"><b>🎁 Special Offers</b><small>Discover beauty deals and savings</small></div><div class="service-card"><b>♡ Customer Support</b><small>We're here to help you</small></div></div>
</section>
<main class="shop-wrap" id="collection">
<div class="section-title"><h2>Discover Our Collection</h2><span style="color:#8b2be2;font-size:13px">Beauty essentials, curated for you</span></div>
<form class="toolbar" method="get" action="index.php">
<input type="search" name="q" placeholder="Search products..." value="<?=e($search)?>">
<select name="category"><option value="">All categories</option><?php foreach($categories as $cat): ?><option value="<?=e($cat)?>" <?=$category===$cat?'selected':''?>><?=e($cat)?></option><?php endforeach; ?></select>
<button type="submit">FILTER PRODUCTS</button></form>
<div class="categories"><a class="<?=$category===''?'active':''?>" href="index.php">All Products</a><?php foreach($categories as $cat): ?><a class="<?=$category===$cat?'active':''?>" href="?category=<?=urlencode((string)$cat)?>"><?=e($cat)?></a><?php endforeach; ?></div>
<div class="results-line"><span><?=count($products)?> products</span><span><?= $category!=='' ? e($category) : 'Explore all categories' ?></span></div>
<?php if(!$products): ?><div class="no-products">No products found. Please try another category or search term.</div><?php else: ?>
<div class="product-grid">
<?php foreach($products as $product): ?>
<article class="product-card">
<a class="product-image-link" href="product.php?id=<?=(int)$product['id']?>"><img class="product-image" src="<?=e($product['image_url'])?>" alt="<?=e($product['name'])?>" loading="lazy" onerror="this.onerror=null;this.src='uploads/products/p001.svg';"></a>
<div class="product-name"><a href="product.php?id=<?=(int)$product['id']?>"><?=e($product['name'])?></a></div><div class="product-category"><?=e($product['category'])?></div><div class="product-price">RM <?=number_format((float)$product['price'],2)?></div>
<div class="product-actions"><a href="product.php?id=<?=(int)$product['id']?>">VIEW DETAILS</a>
<form class="titech-add-form" method="post" action="cart.php"><input type="hidden" name="action" value="add"><input type="hidden" name="product_id" value="<?=(int)$product['id']?>"><input type="hidden" name="quantity" value="1"><button type="submit" <?=((int)$product['stock']<1?'disabled':'')?>>ADD TO BAG</button></form></div>
</article>
<?php endforeach; ?>
</div><?php endif; ?>
</main>
<footer class="footer"><strong>TITECH BEAUTY</strong> · Beauty · Care · Confidence<br><br>Premium beauty essentials, thoughtfully curated for you.</footer>
<div id="titech-cart-popup" role="dialog" aria-live="polite" aria-label="Shopping bag">
<div class="cart-head"><h3>✓ ADDED TO YOUR BAG</h3><button class="cart-close" type="button" id="close-cart">×</button></div>
<div id="titech-cart-items"></div><div class="cart-total" id="titech-cart-total"></div>
<div class="cart-buttons"><a class="checkout-btn" href="checkout.php">PROCEED TO CHECKOUT</a><button class="continue-btn" type="button" id="continue-shopping">CONTINUE SHOPPING</button></div>
</div><div id="titech-toast" role="status"></div>
<script>
(() => {
const popup=document.getElementById('titech-cart-popup'), itemBox=document.getElementById('titech-cart-items'), totalBox=document.getElementById('titech-cart-total'), countBox=document.getElementById('bag-count'), toast=document.getElementById('titech-toast');
let audio=null, toastTimer=null;
function sound(kind){}
function message(t){toast.textContent=t;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2200);}
function render(data){const cart=Array.isArray(data.cart)?data.cart:[];itemBox.replaceChildren();cart.forEach(item=>{const row=document.createElement('div');row.className='cart-item';const im=document.createElement('img');im.src=item.image_url||'uploads/products/p001.svg';im.alt=item.name||'Product';im.onerror=()=>{im.onerror=null;im.src='uploads/products/p001.svg';};const d=document.createElement('div'),nm=document.createElement('strong'),qt=document.createElement('div');nm.textContent=item.name||'Product';qt.textContent='Qty: '+Number(item.quantity||0)+' · RM '+(Number(item.price||0)*Number(item.quantity||0)).toFixed(2);d.append(nm,qt);row.append(im,d);itemBox.append(row);});countBox.textContent=String(data.count??cart.reduce((s,i)=>s+Number(i.quantity||0),0));totalBox.textContent='TOTAL: RM '+(data.total||'0.00');}
function open(){popup.classList.add('show');}function close(){popup.classList.remove('show');}
document.querySelectorAll('.titech-add-form').forEach(form=>form.addEventListener('submit',async ev=>{ev.preventDefault();const btn=form.querySelector('button');if(btn)btn.disabled=true;try{const r=await fetch('cart.php',{method:'POST',body:new FormData(form),headers:{'X-Requested-With':'XMLHttpRequest','Accept':'application/json'}});const d=await r.json();if(!r.ok||!d.success){message(d.message||'Unable to add product.');return;}sound('click');window.dispatchEvent(new Event('titech:success'));render(d);open();}catch(e){message('Cart connection error. Please try again.');}finally{if(btn)btn.disabled=false;}}));
document.getElementById('close-cart').addEventListener('click',close);document.getElementById('continue-shopping').addEventListener('click',close);
document.getElementById('open-bag').addEventListener('click',async ev=>{ev.preventDefault();sound('click');try{const r=await fetch('cart.php',{method:'POST',headers:{'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded'},body:'action=view'});const d=await r.json();if(d.success){render(d);open();}else message('Could not load your bag.');}catch(e){message('Could not load your bag.');}});
})();
</script>
<script src="titech-effects.js?v=20261110" defer></script></body></html>
