import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {validateInterest} from './validate.mjs';
const sample={name:'Test Driver',email:'USER@example.com',zip:'71921',trailer:'Njord',date:'2027-05-01',message:'Boat trailer',consent:true,'cf-turnstile-response':'mock'};
test('valid opening request normalized',()=>{assert.equal(validateInterest(sample).record.email,'user@example.com');assert.equal(validateInterest(sample).record.trailer_series,'Njord')});
for(const patch of [{consent:false},{email:'bad'},{zip:'1'},{trailer:'Unknown'},{date:'2027-02-30'},{website:'bot'},{'cf-turnstile-response':''}])test('reject '+JSON.stringify(patch),()=>assert.throws(()=>validateInterest({...sample,...patch})));
test('local links resolve and pages have canonical metadata',()=>{const files=fs.readdirSync('public').filter(x=>x.endsWith('.html'));for(const file of files){const html=fs.readFileSync('public/'+file,'utf8');assert.match(html,/<title>[^<]+<\/title>/);assert.match(html,/rel="canonical"/);for(const [,url] of html.matchAll(/(?:href|src)="(\/[a-zA-Z0-9./_-]*)"/g)){if(url==='/')continue;assert.ok(fs.existsSync('public'+url)||fs.existsSync('public'+url+'.html'),file+' missing '+url);}}});
test('no payment endpoint or live booking copy',()=>{assert.deepEqual(fs.readdirSync('api').sort(),['interest.js','rentals.js']);assert.match(fs.readFileSync('public/index.html','utf8'),/No reservations or payments are being accepted/)});

import catalog from '../api/rentals.js';
test('catalog is empty, fail-closed and read only',()=>{let status,body;const res={setHeader(){},status(n){status=n;return this},json(x){body=x;return this}};catalog({method:'GET'},res);assert.equal(status,200);assert.deepEqual(body,{version:1,mode:'prelaunch',bookingsEnabled:false,items:[]});catalog({method:'POST'},res);assert.equal(status,405)});
test('reservation and customer screens cannot take payment or personal details',()=>{for(const name of ['reserve','my-rental']){const html=fs.readFileSync('public/'+name+'.html','utf8');assert.match(html,/name="robots" content="noindex,follow"/);assert.doesNotMatch(html,/<form|autocomplete="cc-|type="email"/)}assert.match(fs.readFileSync('public/reserve.html','utf8'),/disabled aria-disabled="true"/)});
test('opening form default disabled',()=>assert.match(fs.readFileSync('public/opening-list.html','utf8'),/<fieldset id="interest-fields" disabled>/));
test('private screens excluded from sitemap',()=>assert.doesNotMatch(fs.readFileSync('public/sitemap.xml','utf8'),/\/(reserve|my-rental|404)<\/loc>/));

test('future driver and agreement fields are disabled',()=>{const html=fs.readFileSync('public/reserve.html','utf8');assert.match(html,/<fieldset disabled class="preview-fields">/);assert.match(html,/<button type="button" disabled>Proceed to secure checkout/);assert.doesNotMatch(html,/<script[^>]*stripe|https:\/\/checkout.stripe/)});
test('favicon and social assets exist, with canonical sharing metadata',()=>{for(const name of ['favicon.ico','favicon-32.png','favicon-96.png','apple-touch-icon.png','brand-icon-512.png','assets/social-preview.jpg'])assert.ok(fs.statSync('public/'+name).size>0);for(const name of fs.readdirSync('public').filter(f=>f.endsWith('.html'))){const html=fs.readFileSync('public/'+name,'utf8');assert.match(html,/href="\/favicon-96.png"/);assert.match(html,/property="og:url" content="https:\/\/www\.irongoattrailers\.com\//);assert.match(html,/property="og:image" content="https:\/\/www\.irongoattrailers\.com\/assets\/social-preview.jpg"/);assert.match(html,/name="twitter:card" content="summary_large_image"/)}});
test('structured data does not pretend to have live offers or a storefront',()=>{const html=fs.readFileSync('public/index.html','utf8');const data=JSON.parse(html.match(/id="brand-schema">(.*?)<\/script>/)[1]);assert.deepEqual(data['@graph'].map(x=>x['@type']),['Organization','WebSite']);assert.doesNotMatch(JSON.stringify(data),/aggregateRating|openingHours|streetAddress|offers/)});
test('canonical apex redirect is host scoped',()=>{const v=JSON.parse(fs.readFileSync('vercel.json'));assert.deepEqual(v.redirects[0].has,[{type:'host',value:'irongoattrailers.com'}]);assert.equal(v.redirects[0].destination,'https://www.irongoattrailers.com/:path*');assert.equal(v.redirects[0].permanent,true)});

test('sitemap uses the purchased hostname and matches every indexable canonical',()=>{
  const origin='https://www.irongoattrailers.com';
  const xml=fs.readFileSync('public/sitemap.xml','utf8');
  const urls=Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1]);
  const expected=[];
  for(const file of fs.readdirSync('public').filter(f=>f.endsWith('.html'))){
    const html=fs.readFileSync('public/'+file,'utf8');
    const url=origin+(file==='index.html'?'/':'/'+file.slice(0,-5));
    assert.ok(html.includes('<link rel="canonical" href="'+url+'">'),file);
    if(html.includes('name="robots" content="index,follow"')) expected.push(url);
  }
  assert.deepEqual(urls.sort(),expected.sort());
  if(process.env.VERCEL_ENV==='production' && process.env.SITE_INDEXABLE!=='false')assert.ok(urls.length>0);
  if(urls.length)assert.ok(fs.readFileSync('public/robots.txt','utf8').includes('Sitemap: '+origin+'/sitemap.xml'));
});

test('planner and size links match all proposed prices and deposits',()=>{
 const reference=JSON.parse(fs.readFileSync('docs/planned-rates.json','utf8'));
 const planner=fs.readFileSync('public/reserve.html','utf8');
 const table=fs.readFileSync('public/rates.html','utf8');
 const data=JSON.parse(planner.match(/id="rate-data">(.*?)<\/script>/)[1]);
 const sortRows=rows=>rows.map(row=>JSON.stringify(row)).sort();
 assert.deepEqual(sortRows(Object.values(data).flatMap(v=>v.rows)),sortRows(reference.groups.flatMap(g=>g[1])));
 for(const [type,v] of Object.entries(data)){
  assert.equal(v.deposit,reference.deposits[v.series]);
  v.rows.forEach(([label,...amounts],i)=>{
   const anchor='<a href="/reserve?type='+type+'&amp;size='+i+'">'+label+'</a></td>';
   assert.ok(table.includes(anchor+amounts.map(n=>'<td>$'+n+'</td>').join('')),type+' '+label);
  });
 }
});
