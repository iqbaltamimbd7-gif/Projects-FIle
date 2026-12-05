(()=>{
  'use strict';
  const dialog=document.getElementById('guestDialog');
  const form=document.getElementById('guestForm');
  const nameInput=document.getElementById('guestNameInput');
  const error=document.getElementById('guestFormError');

  const openGuest=()=>{
    error.hidden=true;
    nameInput.setCustomValidity('');
    dialog.showModal();
  };
  document.getElementById('continueGuest').addEventListener('click',openGuest);
  document.getElementById('demoGuestBtn')?.addEventListener('click',openGuest);
  document.getElementById('guestCancel').addEventListener('click',()=>dialog.close());
  nameInput.addEventListener('input',()=>nameInput.setCustomValidity(''));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const name=nameInput.value.trim().replace(/\s+/gu,' ');
    if(!name){
      const message='Enter your name.';
      nameInput.setCustomValidity(window.SaymaLanguage?.translate(message)??message);
      nameInput.reportValidity();
      return;
    }
    try{
      sessionStorage.setItem('sayma.guest.name',name.slice(0,80));
      document.cookie='sayma_demo=1; max-age=604800; samesite=lax; secure';
      document.cookie='sayma_demo_name='+encodeURIComponent(name.slice(0,40))+'; max-age=604800; samesite=lax; secure';
    }catch(_){
      error.hidden=false;
      return;
    }
    location.assign(window.matchMedia('(max-width: 767px)').matches?'./mobile/':'./desktop.php');
  });
})();
