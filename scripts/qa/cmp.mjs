// ABOUTME: Compares stored lessons of the six imported courses with their authored templates (read-only).
// ABOUTME: Run from /tmp/lineage after building expected.json; signs in as the QA admin.
import fs from 'fs';import {isDeepStrictEqual as eq} from 'util';
const U='https://siuqvhscuiycvdrtiqsh.supabase.co',A=process.env.ANON;
const a=await fetch(`${U}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:A,'content-type':'application/json'},body:JSON.stringify({email:'e2e-admin@insightscollective.org',password:process.env.E2E_ADMIN_PASSWORD})});
const {access_token:t}=await a.json();const H={apikey:A,authorization:`Bearer ${t}`};
const get=async p=>(await fetch(`${U}/rest/v1/${p}`,{headers:H})).json();
const exp=JSON.parse(fs.readFileSync('expected.json'));
const diffKeys=(x,y,p='')=>{const o=[];if(typeof x!=='object'||x===null||typeof y!=='object'||y===null){if(!eq(x,y))o.push(p);return o}for(const k of new Set([...Object.keys(x),...Object.keys(y)]))o.push(...diffKeys(x[k],y[k],p+'.'+k));return o};
for(const c of exp){
 const [course]=await get(`courses?id=eq.${c.id}&select=title,published,status,settings`);
 const mods=await get(`modules?course_id=eq.${c.id}&select=id,title,position,published`);
 const items=await get(`content_items?course_id=eq.${c.id}&select=id,module_id,position,title,type,published,settings&order=position`);
 const issues=[];
 if(course.title!==c.title)issues.push('course title');
 if(mods.length!==1||mods[0].id!==c.moduleId||mods[0].title!==c.moduleTitle)issues.push('module '+JSON.stringify(mods.map(m=>[m.id===c.moduleId,m.title===c.moduleTitle])));
 if(items.length!==c.items.length)issues.push(`items ${items.length}/${c.items.length}`);
 for(const e of c.items){const r=items.find(i=>i.id===e.id);if(!r){issues.push('missing '+e.id);continue}
  if(r.module_id!==c.moduleId)issues.push(e.id+' module');if(r.position!==e.position)issues.push(e.id+' pos');if(r.title!==e.title)issues.push(e.id+' title');
  const d=diffKeys(e.guidedLesson,r.settings?.guidedLesson);if(d.length)issues.push(`${e.position}: ${d.slice(0,8).join(' ')}${d.length>8?' +'+(d.length-8):''}`);}
 console.log(`${c.title} | stored pub=${course.published}/${course.status} tmpl.pub=${c.published} ver=${course.settings?.template?.version} | ${issues.length?issues.join('; '):'MATCH'}`);
}
