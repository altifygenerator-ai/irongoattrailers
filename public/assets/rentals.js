const catalog=document.querySelector('#catalog-results');
const type=document.querySelector('#catalog-type');
const search=document.querySelector('#catalog-search');
if(catalog && type && search){
 const empty=document.querySelector('#catalog-empty'), count=document.querySelector('#catalog-count');
 let items=[];
 const element=(tag,text,cls)=>{const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node;};
 const render=()=>{
  const q=search.value.trim().toLowerCase();
  const labelFor=x=>Array.from(type.options).find(o=>o.value===x.series)?.textContent||'';
  const visible=items.filter(x=>(!type.value||x.series===type.value)&&(!q||`${x.name} ${labelFor(x)} ${x.lengthFt??''}`.toLowerCase().includes(q)));
  catalog.replaceChildren();
  count.textContent=`${visible.length} trailer${visible.length===1?'':'s'} listed`;
  empty.hidden=visible.length>0;
  for(const x of visible){const card=element('article','','tile');card.append(element('h3',x.name),element('p',x.lengthFt?`${x.lengthFt} ft · Specs subject to confirmation`:'Specifications pending'),element('p','Reservations pending','category-status'));if(Number.isInteger(x.dailyCents)&&x.dailyCents>0)card.append(element('p',`Published daily rate: $${(x.dailyCents/100).toFixed(2)}`));catalog.append(card);}
 };
 type.addEventListener('change',render);search.addEventListener('input',render);
 document.querySelector('#catalog-reset').addEventListener('click',()=>{type.value='';search.value='';render();});
 // Failure stays empty and never implies live availability.
 fetch('/api/rentals',{headers:{Accept:'application/json'},cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(data?.version===1&&Array.isArray(data.items)){items=data.items.filter(x=>x&&typeof x.name==='string'&&typeof x.series==='string');}
  document.querySelector("#stock").hidden=!items.length;
  if(items.length)document.querySelector("#stock-note").textContent="Dates are not available to book yet.";
  render();}).catch(()=>{document.querySelector("#stock-note").textContent="We couldn’t load the inventory. Please refresh to check again.";});
}
const byId=id=>document.getElementById(id);
if(byId('rate-data')){
 const rates=JSON.parse(byId('rate-data').textContent);
 const choice=byId('plan-type'),size=byId('size'),start=byId('plan-start'),end=byId('plan-end');
 const query=new URLSearchParams(location.search);
 const duration=Number(query.get("days"));
 const preset=[1,2,7].includes(duration);
 let suggestedEnd='';
 if(preset)start.addEventListener('change',()=>{
  if(start.value&&(!end.value||end.value===suggestedEnd)){
   end.valueAsNumber=start.valueAsNumber+duration*86400000;
   suggestedEnd=end.value;
  }
 });
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const today=['year','month','day'].map(key=>parts.find(p=>p.type===key).value).join('-');
 start.min=today;
 start.value=query.get('start')||'';
 end.value=query.get('end')||'';
 if(Object.hasOwn(rates,query.get('type')))choice.value=query.get('type');
 function populate(){
  size.replaceChildren(...rates[choice.value].rows.map(([label],i)=>new Option(label,i)));
 }
 populate();
 if(query.has('size')&&rates[choice.value].rows.some((_,i)=>String(i)===query.get('size')))size.value=query.get('size');
 function update(){
  const data=rates[choice.value];
  const [label,day,pair,week]=data.rows[size.selectedIndex];
  const days=(end.valueAsNumber-start.valueAsNumber)/86400000;
  end.min=start.value>=today?start.value:today;
  byId('summary-type').textContent=choice.selectedOptions[0].text+' · '+label;
  byId('stage').textContent=data.future?'Future addition. No opening date for this type.':'Planned for the opening fleet.';
  const prices=[['24 hours',day],['2 days',pair],['7 days',week],['Refundable deposit',data.deposit]];
  byId('prices').replaceChildren(...prices.map(([title,cost])=>{
   const p=document.createElement('p'),b=document.createElement('b');
   b.textContent='$'+cost;p.append(title,b);return p;
  }));
  let note=preset?"Choose pickup to fill in a "+duration+"-day rental. You can change the return date.":"Choose both dates to compare your trip with the listed rates.";
  let result='';
  if(start.value&&start.value<today)note='Choose today or a later pickup date.';
  else if(start.value&&end.value){
   if(days<=0)note='Choose a return date after pickup.';
   else{
    const rate=({1:day,2:pair,7:week})[days];
    note=days+(days===1?' day':' days')+' between pickup and return.';
    result=rate?'Estimated rental: $'+rate:'We haven’t set a rate for this length of rental yet.';
   }
  }
  byId('plan-note').textContent=note;
  byId('estimate').textContent=result;
  const params=new URLSearchParams({type:choice.value,size:size.value});
  if(preset)params.set("days",duration);
  if(start.value)params.set('start',start.value);
  if(end.value)params.set('end',end.value);
  history.replaceState(null,'','?'+params);
  byId('updates').href='/opening-list?'+new URLSearchParams({trailer:data.series,date:start.value>=today?start.value:''});
  byId('updates').hidden=!window.IRON_GOAT_CONFIG?.turnstileSiteKey;
 }
 choice.addEventListener('change',()=>{populate();update()});
 for(const field of [size,start,end])field.addEventListener('change',update);
 update();
}
