(()=>{
  'use strict';
  const dialog=document.getElementById('guestDialog');
  const form=document.getElementById('guestForm');
  const nameInput=document.getElementById('guestNameInput');
  const error=document.getElementById('guestFormError');
  const agree=document.getElementById('guestAgree');
  const agreeBtn=document.getElementById('guestAgreeBtn');
  agree.addEventListener('change',()=>{agreeBtn.disabled=!agree.checked;});

  const openGuest=()=>{
    error.hidden=true;
    agree.checked=false;agreeBtn.disabled=true;
    nameInput.setCustomValidity('');
    dialog.showModal();
  };
  document.getElementById('continueGuest').addEventListener('click',openGuest);
  document.getElementById('demoGuestBtn')?.addEventListener('click',openGuest);
  document.getElementById('guestCancel').addEventListener('click',()=>dialog.close());
  nameInput.addEventListener('input',()=>nameInput.setCustomValidity(''));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const name=nameInput.value.trim().replace(/\s+/gu,' ')||'Guest';
    if(!agree.checked)return;
    try{
      sessionStorage.setItem('sayma.guest.name',name.slice(0,80));
      const role=form.querySelector('input[name="guestRole"]:checked')?.value==='worker'?'worker':'admin';
      document.cookie=(role==='worker'?'sayma_demo_worker':'sayma_demo')+'=1; max-age=604800; samesite=lax; secure';
      form.dataset.role=role;
      document.cookie='sayma_demo_name='+encodeURIComponent(name.slice(0,40))+'; max-age=604800; samesite=lax; secure';
    }catch(_){
      error.hidden=false;
      return;
    }
    location.assign(form.dataset.role==='worker'?'./worker/index.html':(window.matchMedia('(max-width: 767px)').matches?'./mobile/':'./desktop.php'));
  });
})();
