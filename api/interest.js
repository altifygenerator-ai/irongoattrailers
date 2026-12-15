import { validateInterest } from '../scripts/validate.mjs';
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({message:'Method not allowed.'});}
  const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY, url=process.env.SUPABASE_URL, captcha=process.env.TURNSTILE_SECRET_KEY;
  if(!key||!url||!captcha||process.env.INTEREST_ENABLED!=='true')return res.status(503).json({message:'The opening list is not accepting requests yet.'});
  try{
    if(!String(req.headers['content-type']||'').startsWith('application/json'))return res.status(415).json({message:'Invalid request format.'});
    const raw=typeof req.body==='string'?JSON.parse(req.body):req.body;
    const {record,token}=validateInterest(raw);
    const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:captcha,response:token}),signal:AbortSignal.timeout(8000)});
    const check=await verify.json();
    const allowed=new URL(process.env.SITE_URL||'https://www.irongoattrailers.com').hostname;
    if(!check.success||check.hostname!==allowed)return res.status(400).json({message:'Please complete the spam check again.'});
    const headers={'apikey':key,'content-type':'application/json','Prefer':'resolution=ignore-duplicates,return=minimal'};
    if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;
    const response=await fetch(new URL('/rest/v1/opening_interests?on_conflict=email,trailer_series,zip',url),{method:'POST',headers,body:JSON.stringify(record),signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('Storage request failed');
    return res.status(201).json({ok:true});
  }catch(err){return res.status(err instanceof TypeError&&err.message.startsWith('Invalid:')?400:503).json({message:err instanceof TypeError&&err.message.startsWith('Invalid:')?err.message.slice(9):'Could not save your request. Please try again later.'});}
}
