document.documentElement.classList.add('js');
const toggle=document.querySelector('.nav-toggle'),nav=document.querySelector('#main-nav');
if(toggle&&nav){toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.focus();}});}
for(const link of document.querySelectorAll('.navlinks a'))if(link.getAttribute('href')===location.pathname.replace(/\.html$/,''))link.setAttribute('aria-current','page');
const form=document.querySelector('#interest');
if(form){const status=document.querySelector('#form-status'),btn=form.querySelector('button');const cfg=window.IRON_GOAT_CONFIG||{};if(!cfg.turnstileSiteKey){btn.disabled=true;status.textContent='The opening list is not connected yet. Please check back soon.';}else{document.querySelector("#interest-fields")?.removeAttribute("disabled");btn.disabled=false;status.textContent="";const widget=document.querySelector('.cf-turnstile');widget.dataset.sitekey=cfg.turnstileSiteKey;const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js';s.async=true;s.defer=true;document.head.append(s);form.addEventListener('submit',async e=>{e.preventDefault();btn.disabled=true;status.textContent='Sending…';try{const body=Object.fromEntries(new FormData(form));body.consent=form.elements.consent.checked;const response=await fetch('/api/interest',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const data=await response.json();if(!response.ok)throw Error(data.message||'Could not save your request.');status.textContent='You’re on the list. We’ll be in touch when rentals open.';form.reset();}catch(err){status.textContent=err.message||'Something went wrong. Please try again.';}finally{btn.disabled=false;window.turnstile?.reset();}});}}

if(form&&window.IRON_GOAT_CONFIG?.turnstileSiteKey){
 document.querySelector('#signup').hidden=false;
 document.querySelector('#offline').hidden=true;
 const params=new URLSearchParams(location.search);
 if(params.has('trailer'))form.elements.trailer.value=params.get('trailer');
 if(params.has('date'))form.elements.date.value=params.get('date');
}
const periods=document.querySelector('.period');
if(periods){
 periods.hidden=false;
 const controls=[...periods.querySelectorAll('button')];
 controls.forEach((button,i)=>button.addEventListener('click',()=>{
  remember(i);
  for(const control of controls)control.setAttribute('aria-pressed',String(control===button));
  for(const cost of document.querySelectorAll('[data-cost]')){
   cost.textContent='$'+cost.dataset.cost.split(',')[i];
   cost.nextElementSibling.textContent=[' / day',' / 2 days',' / week'][i];
  }
 }));
 const saved=new URLSearchParams(location.search).get('days');
 function remember(index){
  const days=[1,2,7][index];
  const url=new URL(location);
  url.searchParams.set('days',days);
  history.replaceState(null,'',url);
  for(const link of document.querySelectorAll('.model a')){
   const target=new URL(link.href);
   target.searchParams.set('days',days);
   link.href=target;
  }
 }

 const selected=['1','2','7'].indexOf(saved);
 if(selected>=0) controls[selected].click();
}
