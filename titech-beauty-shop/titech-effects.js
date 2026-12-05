/* TITECH Beauty audio map
   Auth buttons: short UI tap; storefront: hover + button click;
   typing fields: rapid keyboard loop while actively typing;
   success feedback: positive selection chime.
*/
(()=>{'use strict';
const root='assets/sounds/';
const path=location.pathname.toLowerCase();
const auth=/\/(login|register|verify-email|resend-otp|forgot-password|reset-password|account|profile|wallet)\.php$/.test(path);
const files={
 authClick:['auth-click-01.wav','auth-click-02.wav','auth-click-03.wav'],
 hover:['store-ui-01.wav','store-ui-02.wav'],
 click:['store-ui-03.wav','store-ui-04.wav'],
 typing:'typing-keyboard.wav',
 success:'success-chime.wav'
};
let lastHover=0,typingAudio=null,typingStop=null;
function oneShot(file,volume){
 try{const a=new Audio(root+file);a.preload='auto';a.volume=volume;a.play().catch(()=>{});}catch(e){}
}
function random(list){return list[Math.floor(Math.random()*list.length)];}
const targets='a,button,[role="button"],input[type="submit"],input[type="button"],.btn,.category-tile,.product-card';
document.addEventListener('pointerover',e=>{
 if(auth)return;
 const el=e.target.closest(targets);if(!el)return;
 const now=performance.now();if(now-lastHover<180)return;lastHover=now;
 oneShot(random(files.hover),.34);
},{passive:true});
document.addEventListener('click',e=>{
 const el=e.target.closest(targets);if(!el)return;
 oneShot(auth?random(files.authClick):random(files.click),auth?.62:.58);
});
function stopTyping(){if(typingAudio){typingAudio.pause();typingAudio.currentTime=0;}if(typingStop){clearTimeout(typingStop);typingStop=null;}}
document.addEventListener('input',e=>{
 const el=e.target;
 if(!el.matches('input:not([type="hidden"]):not([type="submit"]):not([type="button"]),textarea,[contenteditable="true"]'))return;
 if(!typingAudio){typingAudio=new Audio(root+files.typing);typingAudio.loop=true;typingAudio.preload='auto';typingAudio.volume=.22;}
 if(typingAudio.paused)typingAudio.play().catch(()=>{});
 if(typingStop)clearTimeout(typingStop);
 typingStop=setTimeout(stopTyping,520);
});
document.addEventListener('focusout',e=>{
 if(e.target.matches('input,textarea,[contenteditable="true"]')){if(typingStop)clearTimeout(typingStop);typingStop=setTimeout(stopTyping,180);}
});
document.addEventListener('titech:success',()=>oneShot(files.success,.62));
})();
