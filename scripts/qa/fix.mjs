// ABOUTME: Corrects stored lesson settings to match templates by exact id, guarded by updated_at.
// ABOUTME: Dry run by default; --apply writes settings only, never publication flags.
import fs from 'fs';import {isDeepStrictEqual as eq} from 'util';
const U='https://siuqvhscuiycvdrtiqsh.supabase.co',A=process.env.ANON,APPLY=process.argv.includes('--apply');
const a=await fetch(`${U}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:A,'content-type':'application/json'},body:JSON.stringify({email:'e2e-admin@insightscollective.org',password:process.env.E2E_ADMIN_PASSWORD})});
const {access_token:t}=await a.json();const H={apikey:A,authorization:`Bearer ${t}`,'content-type':'application/json',prefer:'return=representation'};
const exp=JSON.parse(fs.readFileSync('expected.json'));
for(const c of exp){const rows=await (await fetch(`${U}/rest/v1/content_items?course_id=eq.${c.id}&select=id,updated_at,published,settings`,{headers:H})).json();
 for(const e of c.items){const r=rows.find(x=>x.id===e.id); if(eq(r.settings.guidedLesson,e.guidedLesson))continue;
  const settings={...r.settings,guidedLesson:e.guidedLesson};
  if(!APPLY){console.log('would update',c.title.slice(0,24),e.position,e.id);continue}
  const u=await fetch(`${U}/rest/v1/content_items?id=eq.${e.id}&updated_at=eq.${encodeURIComponent(r.updated_at)}&select=id,published`,{method:'PATCH',headers:H,body:JSON.stringify({settings})});
  console.log('updated',c.title.slice(0,24),e.position,u.status,JSON.stringify(await u.json()));}}
