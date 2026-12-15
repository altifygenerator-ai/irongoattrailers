import fs from 'node:fs';
const canonical='https://www.irongoattrailers.com';
const origin=(process.env.SITE_URL||canonical).replace(/\/$/,'');
if(origin!==canonical)throw Error('SITE_URL must match the verified canonical www domain');
// Index the public marketing pages in Vercel production by default; previews and local builds never index.
const indexable=process.env.VERCEL_ENV==='production'&&process.env.SITE_INDEXABLE!=='false';
const pages=fs.readdirSync('public').filter(f=>f.endsWith('.html'));
const privatePages=new Set(['reserve.html','my-rental.html','404.html','privacy.html','terms.html','opening-list.html','rentals.html']);
fs.writeFileSync('public/config.js','window.IRON_GOAT_CONFIG='+JSON.stringify({turnstileSiteKey:process.env.INTEREST_ENABLED==='true'?process.env.TURNSTILE_SITE_KEY||'':'',bookingMode:'prelaunch'})+';\n');
// Allow crawling so crawlers can see noindex on non-indexable HTML. Preview deployments should also be protected in Vercel.
fs.writeFileSync('public/robots.txt',`User-agent: *\nAllow: /\n${indexable?`Sitemap: ${origin}/sitemap.xml\n`:''}`);
fs.writeFileSync('public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+(indexable?pages.filter(f=>!privatePages.has(f)):[]).map(f=>`<url><loc>${origin}${f==='index.html'?'/':'/'+f.slice(0,-5)}</loc></url>`).join('')+'</urlset>');
for(const f of pages){let html=fs.readFileSync('public/'+f,'utf8');const url=origin+(f==='index.html'?'/':'/'+f.slice(0,-5));html=html.replace(/<meta(?: data-private="true")? name="robots" content="[^"]*">/,`<meta name="robots" content="${indexable&&!privatePages.has(f)?'index,follow':'noindex,follow'}">`);html=html.replace(/<link rel="canonical" href="[^"]*">/,`<link rel="canonical" href="${url}">`);html=html.replace(/<meta property="og:url" content="[^"]*">/,`<meta property="og:url" content="${url}">`);html=html.replace(/<meta property="og:image" content="[^"]*">/,`<meta property="og:image" content="${origin}/assets/social-preview.jpg">`);fs.writeFileSync('public/'+f,html);}
console.log(`Built ${pages.length} pages; ${indexable?pages.length-privatePages.size:0} indexable`);
