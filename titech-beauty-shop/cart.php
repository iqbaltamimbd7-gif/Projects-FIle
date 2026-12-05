<?php
require_once __DIR__ . '/titech-bootstrap.php';
$isAjax = (
    strtolower($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'xmlhttprequest'
    || strpos(strtolower($_SERVER['HTTP_ACCEPT'] ?? ''), 'application/json') !== false
);
if (!isset($_SESSION['titech_cart'])) $_SESSION['titech_cart'] = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    $id = (int)($_POST['product_id'] ?? 0);
    $qty = max(1, (int)($_POST['quantity'] ?? 1));
    if ($action === 'add' && $id > 0) {
        $stmt = $pdo->prepare("SELECT id,name,price,stock,image_url FROM products WHERE id=? AND is_active=1");
        $stmt->execute([$id]); $product = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$product || (int)$product['stock'] < 1) {
            http_response_code(404); $error = 'Product unavailable';
        } else {
            $old = (int)($_SESSION['titech_cart'][$id]['quantity'] ?? 0);
            $_SESSION['titech_cart'][$id] = [
                'id'=>$id,'name'=>$product['name'],'price'=>(float)$product['price'],
                'image_url'=>$product['image_url'],'quantity'=>min($old+$qty,(int)$product['stock'])
            ];
        }
    } elseif ($action === 'remove' && $id > 0) {
        unset($_SESSION['titech_cart'][$id]);
    } elseif ($action === 'update' && $id > 0 && isset($_SESSION['titech_cart'][$id])) {
        $_SESSION['titech_cart'][$id]['quantity'] = $qty;
    }
    $cart = array_values($_SESSION['titech_cart']); $count=0; $total=0;
    foreach ($cart as $item) {$count+=(int)$item['quantity'];$total+=(float)$item['price']*(int)$item['quantity'];}
    if ($isAjax) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(isset($error)?['success'=>false,'message'=>$error]:['success'=>true,'cart'=>$cart,'count'=>$count,'total'=>number_format($total,2)]);
        exit;
    }
    header('Location: cart.php'); exit;
}
$cart = array_values($_SESSION['titech_cart']); $count=0; $total=0;
foreach ($cart as $item) {$count+=(int)$item['quantity'];$total+=(float)$item['price']*(int)$item['quantity'];}
function cart_h($v){return htmlspecialchars((string)$v,ENT_QUOTES,'UTF-8');}
?>
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your Bag | TITECH Beauty</title><link rel="icon" href="favicon.svg"><style>
*{box-sizing:border-box}body{margin:0;background:#faf8fc;color:#24192f;font:15px Arial,sans-serif}.top{background:#171122;color:white;padding:20px 5vw}.top a{color:#f1d9ff;text-decoration:none;font:24px Georgia}.wrap{max-width:1050px;margin:35px auto;padding:0 4vw 70px}.crumb{font-size:12px;color:#887d93;margin-bottom:22px}.title{font:34px Georgia;margin:0 0 24px}.layout{display:grid;grid-template-columns:1fr 300px;gap:22px}.items,.summary{background:#fff;border:1px solid #e9e1f0;border-radius:16px;padding:18px;box-shadow:0 10px 30px #24152d0b}.item{display:grid;grid-template-columns:90px 1fr auto;gap:16px;align-items:center;padding:14px 0;border-bottom:1px solid #eee8f3}.item img{width:90px;height:90px;object-fit:contain;background:#f7f3fa;border-radius:10px}.item h3{font:18px Georgia;margin:0 0 7px}.muted{font-size:12px;color:#82778e}.price{font-weight:bold;color:#8235aa}.qty{width:65px;padding:8px;border:1px solid #ddd0e9;border-radius:7px}.remove{display:block;margin-top:8px;color:#a34170;font-size:11px;background:none;border:0;cursor:pointer}.summary h2{font:22px Georgia;margin:0 0 16px}.sumrow{display:flex;justify-content:space-between;padding:9px 0;color:#6d6279;font-size:13px}.sumtotal{font-size:19px;font-weight:bold;color:#8235aa;border-top:1px solid #eee;padding-top:15px}.checkout{display:block;text-align:center;background:linear-gradient(100deg,#7e2ca8,#c34dbb);color:white;text-decoration:none;padding:14px;border-radius:9px;margin-top:15px;font-weight:bold;font-size:12px}.continue{display:inline-block;margin-top:18px;color:#8235aa;text-decoration:none;font-size:13px}.empty{text-align:center;padding:55px 15px;color:#81758f}.empty b{display:block;font:25px Georgia;color:#261831;margin-bottom:10px}
@media(max-width:700px){.layout{grid-template-columns:1fr}.item{grid-template-columns:70px 1fr auto;gap:10px}.item img{width:70px;height:70px}.title{font-size:29px}}
</style></head><body><header class="top"><a href="index.php">TRI TITECH BEAUTY</a></header><main class="wrap"><div class="crumb"><a href="index.php">Home</a> / Your Shopping Bag</div><h1 class="title">Your Shopping Bag</h1>
<?php if(!$cart): ?><section class="items empty"><b>Your bag is waiting for you</b>Your selected beauty essentials will appear here.<br><a class="continue" href="index.php">← Continue Shopping</a></section>
<?php else: ?><div class="layout"><section class="items">
<?php foreach($cart as $item): ?><div class="item"><img src="<?=cart_h($item['image_url']?:'uploads/products/p001.svg')?>" alt="<?=cart_h($item['name'])?>" onerror="this.src='uploads/products/p001.svg'"><div><h3><?=cart_h($item['name'])?></h3><div class="muted">RM <?=number_format((float)$item['price'],2)?> each</div><form method="post" action="cart.php" style="margin-top:9px"><input type="hidden" name="action" value="update"><input type="hidden" name="product_id" value="<?=(int)$item['id']?>"><label class="muted">Qty <input class="qty" type="number" name="quantity" min="1" value="<?=(int)$item['quantity']?>"></label><button class="remove" formaction="cart.php" name="action" value="remove" onclick="this.form.querySelector('[name=product_id]').value='<?=(int)$item['id']?>'">Remove item</button></form></div><div class="price">RM <?=number_format((float)$item['price']*(int)$item['quantity'],2)?></div></div><?php endforeach; ?>
<a class="continue" href="index.php">← Continue Shopping</a></section><aside class="summary"><h2>Order Summary</h2><div class="sumrow"><span>Items</span><span><?=$count?></span></div><div class="sumrow sumtotal"><span>Total</span><span>RM <?=number_format($total,2)?></span></div><a class="checkout" href="checkout.php">PROCEED TO CHECKOUT →</a><a class="continue" href="index.php">Continue Shopping</a></aside></div><?php endif; ?>
</main><script src="titech-effects.js?v=20261110" defer></script></body></html>
