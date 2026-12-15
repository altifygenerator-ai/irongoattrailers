export function validateInterest(x){
  const invalid=m=>{throw new TypeError('Invalid: '+m)};
  if(!x||typeof x!=='object'||Array.isArray(x)||JSON.stringify(x).length>10000)invalid('Invalid request.');
  const str=(k,max)=>{if(x[k]===undefined)return '';if(typeof x[k]!=='string'||x[k].length>max)invalid('Check your form fields.');return x[k].trim()};
  const name=str('name',100),email=str('email',254).toLowerCase(),zip=str('zip',5),trailer=str('trailer',40),date=str('date',10),message=str('message',500),token=str('cf-turnstile-response',2048);
  if(str('website',100)||!name||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||!/^\d{5}$/.test(zip)||!['Raven','Iron Goat','Sleipnir','Mjolnir','Heimdall','Njord','Fenrir','Jormungandr','Other'].includes(trailer)||x.consent!==true||!token)invalid('Please complete all required fields and the spam check.');
  if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))invalid('Please enter a valid date.');
  return {record:{name,email,zip,trailer_series:trailer,requested_date:date||null,message:message||null,consent_version:'prelaunch-v1'},token};
}
