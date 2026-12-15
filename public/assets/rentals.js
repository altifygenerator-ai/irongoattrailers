const catalog=document.querySelector('#catalog-results');
const type=document.querySelector('#catalog-type');
const search=document.querySelector('#catalog-search');
if(catalog && type && search){
 const empty=document.querySelector('#catalog-empty'), count=document.querySelector('#catalog-count');
 let items=[];
 const element=(tag,text,cls)=>{const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node;};
 const render=()=>{
  const q=search.value.trim().toLowerCase();
  const visible=items.filter(x=>(!type.value||x.series===type.value)&&(!q||`${x.name} ${x.series} ${x.lengthFt??''}`.toLowerCase().includes(q)));
  catalog.replaceChildren();
  count.textContent=`${visible.length} trailer${visible.length===1?'':'s'} listed`;
  empty.hidden=visible.length>0;
  for(const x of visible){const card=element('article','','tile');card.append(element('span',x.series,'series'),element('h3',x.name),element('p',x.lengthFt?`${x.lengthFt} ft · Specs subject to confirmation`:'Specifications pending'),element('p','Reservations pending','category-status'));if(Number.isInteger(x.dailyCents)&&x.dailyCents>0)card.append(element('p',`Published daily rate: $${(x.dailyCents/100).toFixed(2)}`));catalog.append(card);}
 };
 type.addEventListener('change',render);search.addEventListener('input',render);
 document.querySelector('#catalog-reset').addEventListener('click',()=>{type.value='';search.value='';render();});
 // Failure stays empty and never implies live availability.
 fetch('/api/rentals',{headers:{Accept:'application/json'},cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(data?.version===1&&Array.isArray(data.items)){items=data.items.filter(x=>x&&typeof x.name==='string'&&typeof x.series==='string');}render();}).catch(render);
}
const start=document.querySelector('#plan-start'), end=document.querySelector('#plan-end'), choice=document.querySelector('#plan-type');
if(start&&end&&choice){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const part=t=>parts.find(p=>p.type===t).value;const dateString=`${part('year')}-${part('month')}-${part('day')}`;
 start.min=dateString;end.min=dateString;
 const update=()=>{document.querySelector('#summary-type').textContent=choice.value?choice.selectedOptions[0].textContent:'Not selected';end.min=start.value||dateString;let days=NaN;if(start.value&&end.value&&start.value>=dateString)days=(Date.parse(end.value)-Date.parse(start.value))/86400000;const valid=Number.isInteger(days)&&days>0;document.querySelector('#summary-days').textContent=valid?`${days} day${days===1?'':'s'}`:'Not selected';document.querySelector('#plan-note').textContent=valid?`Planned duration: ${days} day${days===1?'':'s'}. No availability has been checked.`:start.value&&end.value?'Choose a return date after pickup, with pickup today or later.':'Select dates to estimate the length of your rental.';};
 for(const input of [start,end,choice])input.addEventListener('change',update);update();
}
