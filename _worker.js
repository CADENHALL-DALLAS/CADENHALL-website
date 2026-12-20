const rules={
 "operators": {
  "Your name": [
   "text",
   true,
   100,
   []
  ],
  "Work or contact email": [
   "email",
   true,
   100,
   []
  ],
  "Organization and your role": [
   "text",
   true,
   100,
   []
  ],
  "Direct intake phone": [
   "tel",
   true,
   100,
   []
  ],
  "Cities, counties and ZIP codes served": [
   "text",
   true,
   100,
   []
  ],
  "Room types and current open bed count": [
   "text",
   true,
   100,
   []
  ],
  "Earliest availability": [
   "date",
   true,
   100,
   []
  ],
  "Monthly rate and total move-in cost": [
   "text",
   true,
   100,
   []
  ],
  "Accepted payment sources": [
   "text",
   true,
   100,
   []
  ],
  "Accessibility features and available supports": [
   "text",
   true,
   100,
   []
  ],
  "Intake requirements and address-review process": [
   "text",
   true,
   100,
   []
  ],
  "Response hours and typical decision time": [
   "text",
   true,
   100,
   []
  ],
  "Preferred contact": [
   "select",
   true,
   450,
   [
    "",
    "Email",
    "Phone"
   ]
  ]
 },
 "services": {
  "Your name": [
   "text",
   true,
   100,
   []
  ],
  "Your email": [
   "email",
   true,
   100,
   []
  ],
  "Service question": [
   "textarea",
   false,
   450,
   []
  ]
 },
 "contributions": {
  "Your name": [
   "text",
   true,
   100,
   []
  ],
  "Work or contact email": [
   "email",
   true,
   100,
   []
  ],
  "Type of contribution": [
   "select",
   true,
   450,
   [
    "",
    "Move-in sponsorship",
    "New bedding or clothing",
    "Unopened shelf-stable food",
    "Vehicle",
    "Home or room",
    "Other"
   ]
  ],
  "Amount or item description and quantity": [
   "text",
   true,
   100,
   []
  ],
  "Pickup area or city": [
   "text",
   true,
   100,
   []
  ],
  "Availability and handoff preference": [
   "text",
   true,
   100,
   []
  ]
 },
 "community": {
  "Your name": [
   "text",
   true,
   100,
   []
  ],
  "Your email": [
   "email",
   true,
   100,
   []
  ],
  "Organization": [
   "text",
   false,
   100,
   []
  ],
  "Reason for contact": [
   "select",
   false,
   450,
   [
    "Referral partnership",
    "Suggest a local resource",
    "Community event"
   ]
  ],
  "What would you like to discuss?": [
   "textarea",
   false,
   450,
   []
  ]
 },
 "topics": {
  "Your name": [
   "text",
   true,
   100,
   []
  ],
  "Your email": [
   "email",
   true,
   100,
   []
  ],
  "Suggested topic": [
   "textarea",
   false,
   450,
   []
  ]
 },
 "careers": {
  "Your name": [
   "text",
   true,
   100,
   []
  ],
  "Your email": [
   "email",
   true,
   100,
   []
  ],
  "Area of interest": [
   "select",
   false,
   450,
   [
    "Outreach",
    "Intake coordination",
    "Housing operations",
    "Other"
   ]
  ],
  "Relevant experience": [
   "textarea",
   false,
   450,
   []
  ]
 },
 "about": {
  "Your name": [
   "text",
   true,
   100,
   []
  ],
  "Your email": [
   "email",
   true,
   100,
   []
  ],
  "Your question": [
   "textarea",
   false,
   450,
   []
  ]
 },
 "contact": {
  "Your name": [
   "text",
   true,
   100,
   []
  ],
  "Your email": [
   "email",
   true,
   100,
   []
  ],
  "Subject": [
   "select",
   false,
   450,
   [
    "General question",
    "Request a callback",
    "Agency inquiry"
   ]
  ],
  "Callback number (optional)": [
   "tel",
   false,
   100,
   []
  ],
  "Message": [
   "textarea",
   false,
   450,
   []
  ]
 }
};
function validate(category,fields){
 if(typeof category!=='string'||!Object.hasOwn(rules,category)||!fields||typeof fields!=='object'||Array.isArray(fields))return
 const schema=rules[category],clean={}
 if(Object.keys(fields).some(k=>!Object.hasOwn(schema,k)))return
 for(const [k,[type,required,max,options]] of Object.entries(schema)){
  let v=fields[k]??''
  if(typeof v!=='string'||v.length>max)return
  v=v.trim()
  if(required&&!v)return
  if(v&&options.length&&!options.includes(v))return
  if(v&&type==='date'&&!/^\d{4}-\d{2}-\d{2}$/.test(v))return
  if(type==='email'&&!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v))return
  clean[k]=v
 }
 return clean
}
async function notify(e,row){
 const {ref,category,sealed}=row,db=e.DB
 const {fields,language}=await box(e.DATA_KEY,ref,sealed,true)
 const es=language==='es'
 const due=new Date(row.created+86400000).toLocaleString('en-US',{timeZone:'America/Chicago'})
 async function send(flag,to,subject,text){
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+e.RESEND_KEY,'Content-Type':'application/json','Idempotency-Key':ref+'-'+flag},body:JSON.stringify({from:e.FROM_EMAIL,reply_to:'info@cadenhall.com',to:[to],subject,text}),signal:AbortSignal.timeout(8000)})
  if(r.ok&&(await r.json()).id)await db.prepare('UPDATE inquiries SET '+flag+'=1 WHERE ref=?').bind(ref).run()
 }
 const tasks=[]
 if(!row.receipt)tasks.push(send('receipt',fields['Your email']||fields['Work or contact email'],
 'Cadenhall · '+(es?'Consulta recibida':'Inquiry received')+' · '+ref,
 es?'Recibimos su consulta. Guarde la referencia '+ref+'. Para consultas posteriores, escriba a info@cadenhall.com. Este recibo no confirma ninguna reserva ni pago.':
 'We received your inquiry. Keep reference '+ref+' for follow-up with info@cadenhall.com. This receipt does not confirm a booking or payment.'))
 if(!row.alert)tasks.push(send('alert',e['ROUTE_'+category.toUpperCase()]||e.STAFF_EMAIL,
 'Cadenhall · '+category+' · '+ref,'Review '+ref+' in the private inquiry queue. Initial follow-up target '+due+' Dallas time.'))
 if(!row.logged&&e.NOTION_TOKEN&&e.NOTION_LOG)tasks.push((async()=>{
  if(!await db.prepare('UPDATE inquiries SET logged=2 WHERE ref=? AND logged=0 RETURNING ref').bind(ref).first())return
  const r=await fetch('https://api.notion.com/v1/blocks/'+e.NOTION_LOG+'/children',{method:'PATCH',headers:{Authorization:'Bearer '+e.NOTION_TOKEN,'Content-Type':'application/json','Notion-Version':'2025-09-03'},body:JSON.stringify({children:[{object:'block',type:'to_do',to_do:{rich_text:[{type:'text',text:{content:'Review '+category+' inquiry in private queue · '+due+' Dallas time'}}],checked:false}}]}),signal:AbortSignal.timeout(8000)})
  if(r.ok)await db.prepare('UPDATE inquiries SET logged=1 WHERE ref=?').bind(ref).run()
 })())
 await Promise.allSettled(tasks)
}
async function staffInquiry(e,body,enabled){
 const {op,ref,state,owner,due}=body,db=e.DB
 if(op==='inbox'){
 const rows=await db.prepare("SELECT ref,category,created,due,updated,state,owner,receipt,alert,logged FROM inquiries ORDER BY (state='closed'),due LIMIT 100 OFFSET ?").bind(Number.isSafeInteger(body.offset)&&body.offset>=0?body.offset:0).all()
 return reply(rows.results.map(r=>({...r,overdue:r.state!=='closed'&&r.due<Date.now(),due:new Date(r.due).toISOString()})))
 }
 const row=await db.prepare('SELECT * FROM inquiries WHERE ref=?').bind(ref).first()
 if(!row)return fail(404)
 if(op==='view')return reply((await box(e.DATA_KEY,ref,row.sealed,true)).fields)
 if(op==='resend'&&enabled){
  await notify(e,row)
  return reply(await db.prepare('SELECT receipt,alert,logged FROM inquiries WHERE ref=?').bind(ref).first())
 }
 if(op==='follow'&&['new','assigned','waiting','closed'].includes(state)&&typeof owner==='string'&&/^[A-Za-z0-9_-]{1,32}$/.test(owner)){
 const deadline=due?Date.parse(due):row.due
 if(!Number.isFinite(deadline))return fail()
 await db.prepare('UPDATE inquiries SET state=?,owner=?,due=?,updated=? WHERE ref=?').bind(state,owner,deadline,Date.now(),ref).run()
 return reply({ok:true})
 }
 return fail()
}
async function inquire(e,body,waitUntil){
 const {category,key,language}=body,db=e.DB,now=Date.now()
 if(typeof key!=='string'||!/^[-a-f0-9]{36}$/.test(key)||!['en','es'].includes(language))return fail()
 const fields=validate(category,body.fields)
 if(!fields)return fail()
 const idem=await digest(JSON.stringify([key,category,fields]))
 const id='IQ-'+random(8),sealed=await box(e.DATA_KEY,id,{fields,language})
 const inserted=await db.prepare('INSERT INTO inquiries(ref,idem,category,sealed,created,due,updated) VALUES(?,?,?,?,?,?,?) ON CONFLICT(idem) DO NOTHING RETURNING *').bind(id,idem,category,sealed,now,now+86400000,now).first()
 const row=inserted||await db.prepare('SELECT ref FROM inquiries WHERE idem=?').bind(idem).first()
 if(inserted)waitUntil(notify(e,row))
 return reply({ok:true,ref:row.ref})
}

const encode=s=>new TextEncoder().encode(s)
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n))).toUpperCase()
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',encode(s)))
const reply=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}})
const fail=(status=400)=>reply({ok:false},status)
const base64=b=>btoa(String.fromCharCode(...new Uint8Array(b)))
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
async function box(secret,ref,payload,decrypt=false){
 const key=await crypto.subtle.importKey('raw',bytes(secret),'AES-GCM',false,['encrypt','decrypt'])
 const iv=decrypt?bytes(payload.split('.')[0]):crypto.getRandomValues(new Uint8Array(12))
 const opts={name:'AES-GCM',iv,additionalData:encode(ref)}
 if(decrypt)return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(opts,key,bytes(payload.split('.')[1]))))
 return base64(iv)+'.'+base64(await crypto.subtle.encrypt(opts,key,encode(JSON.stringify(payload))))
}
async function deliver(env,row){
 const {ref,sealed}=row
 const {data,code}=await box(env.DATA_KEY,ref,sealed,true)
 const spanish=data.language==='es'
 const mail=async (to,subject,text,id)=>{
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_KEY,'Content-Type':'application/json','Idempotency-Key':ref+'-'+id},body:JSON.stringify({from:env.FROM_EMAIL,reply_to:'info@cadenhall.com',to:[to],subject,text}),signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error('Delivery failed')
 }
 const jobs=[]
 if(!row.mailed)jobs.push(Promise.all([
 mail(data.email,spanish?'Cadenhall · Solicitud recibida':'Cadenhall · Request received',
 (spanish?'Referencia y código privado. Guárdelos por separado. La vivienda aún no está confirmada.':'Reference and private code. Keep these private. Housing is not confirmed.')+'\n'+ref+'\n'+code+'\n'+env.ORIGIN+'/#tracker','receipt'),
 mail(env.STAFF_EMAIL,'Cadenhall · Intake review',ref+' is ready for review in the private intake queue.','staff')
 ]).then(()=>env.DB.prepare('UPDATE referrals SET mailed=1 WHERE ref=?').bind(ref).run()))
 if(!row.logged && env.NOTION_TOKEN && env.NOTION_LOG){
 // A generic task only. No applicant attributes, codes or referral IDs.
 const url='https://api.notion.com/v1/blocks/'+env.NOTION_LOG+'/children'
 jobs.push((async()=>{
 const claim=await env.DB.prepare('UPDATE referrals SET logged=2 WHERE ref=? AND logged=0 RETURNING ref').bind(ref).first()
 if(!claim)return
 const r=await fetch(url,{method:'PATCH',headers:{Authorization:'Bearer '+env.NOTION_TOKEN,'Notion-Version':'2025-09-03','Content-Type':'application/json'},body:JSON.stringify({children:[{object:'block',type:'to_do',to_do:{rich_text:[{type:'text',text:{content:'Review the private Cadenhall intake queue · '+day()}}],checked:false}}]}),signal:AbortSignal.timeout(8000)})
 if(r.ok)await env.DB.prepare('UPDATE referrals SET logged=1 WHERE ref=?').bind(ref).run()
 })())
 }
 await Promise.allSettled(jobs)
}
async function onRequest({request:r,env:e,waitUntil}){
 try{
 const db=e.DB
 const staffReady=e.STAFF_TOKEN?.length>=40
 const connected=!!(db&&staffReady&&e.DATA_KEY&&bytes(e.DATA_KEY).length===32&&e.RESEND_KEY&&e.FROM_EMAIL&&e.STAFF_EMAIL&&e.ORIGIN===new URL(r.url).origin)
 const ready=connected&&e.OPEN==='yes'
 const inquiries=connected&&e.INQUIRIES==='yes'&&!!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='inquiries'").first()
 const tracking=!!(db&&e.TRACKING==='yes'&&e.ORIGIN===new URL(r.url).origin)
 if(r.method==='GET'){
 const stock=db&&e.PUBLISH_STOCK==='yes'?await db.prepare('SELECT * FROM stock WHERE id=1').first():null
 return reply({site:'cadenhall',inquiries,intake:ready&&tracking,tracking,tour:e.TOURS==='yes'?e.SQUARE_URL:'',inventory:stock?{sharedBeds:stock.shared,privateRooms:stock.private,checkedOn:stock.stamp}:{}})
 }
 if(!db||r.method!=='POST'||!r.headers.get('Content-Type')?.startsWith('application/json')||new URL(r.url).origin!==e.ORIGIN)return fail(403)
 if(r.headers.get('Origin')&&r.headers.get('Origin')!==e.ORIGIN)return fail(403)
 const size=Number(r.headers.get('content-length'))
 if(!size||size>16000)return fail(413)
 const body=await r.json(),{op,ref}=body
 const staff=staffReady && r.headers.get('Authorization')==='Bearer '+e.STAFF_TOKEN
 if(staff){
 if(['inbox','view','follow','resend'].includes(op))return await staffInquiry(e,body,inquiries)
 if(op==='stock'){
 if(![body.shared,body.private].every(n=>Number.isSafeInteger(n)&&n>=0))return fail()
 await db.prepare('INSERT OR REPLACE INTO stock VALUES(1,?,?,?)').bind(body.shared,body.private,day()).run()
 return reply({ok:true})
 }
 if(op==='queue')return reply((await db.prepare('SELECT ref,created,phase,mailed,logged FROM referrals ORDER BY created DESC LIMIT 100').all()).results)
 if(!ref)return fail()
 const row=await db.prepare('SELECT * FROM referrals WHERE ref=?').bind(ref).first()
 if(!row)return fail(404)
 if(op==='read')return reply((await box(e.DATA_KEY,ref,row.sealed,true)).data)
 if(op==='retry'&&ready){await deliver(e,row);return reply({ok:true})}
 if(op==='update'&&['review','call','closed','received'].includes(body.phase)){
 await db.prepare('UPDATE referrals SET phase=? WHERE ref=?').bind(body.phase,ref).run()
 return reply({ok:true})
 }
 return fail()
 }
 if(r.headers.get('Origin')!==e.ORIGIN||(op==='inquire'?!inquiries:(!tracking||!['refer','status'].includes(op))))return fail(403)
 const now=Date.now(),slot=Math.floor(now/600000)
 const bucket=await digest([slot,op,r.headers.get('CF-Connecting-IP')].join(':'))
 await db.prepare('DELETE FROM limits WHERE expires<?').bind(now).run()
 const limit=await db.prepare('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(bucket,now+1200000).first()
 if(limit.count>(op==='refer'?6:op==='inquire'?12:30))return fail(429)
 if(op==='inquire')return await inquire(e,body,waitUntil)
 if(op==='status'){
 if(typeof ref!=='string'||typeof body.code!=='string')return fail()
 const row=await db.prepare('SELECT phase FROM referrals WHERE ref=? AND digest=?').bind(ref,await digest(ref+body.code)).first()
 return row?reply(row):fail(404)
 }
 const d=body.data
 if(!ready||!d||!/^[-a-f0-9]{36}$/.test(body.key)||d.consent!=='yes'||!['client_name','phone','referrer_name','email'].every(k=>typeof d[k]==='string'&&d[k].trim()&&d[k].length<=160)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(d.email)||!/^\d{1,3}$/.test(d.age)||+d.age>125)return fail()
 const id='CH-'+random(8),code=random(12)
 const idem=await digest(body.key+JSON.stringify(d))
 const sealed=await box(e.DATA_KEY,id,{data:d,code})
 const inserted=await db.prepare('INSERT INTO referrals(ref,idem,sealed,digest,created) VALUES(?,?,?,?,?) ON CONFLICT(idem) DO NOTHING RETURNING *').bind(id,idem,sealed,await digest(id+code),now).first()
 const row=inserted||await db.prepare('SELECT * FROM referrals WHERE idem=?').bind(idem).first()
 if(inserted)waitUntil(deliver(e,row))
 return reply({ok:true,ref:row.ref})
 }catch{return fail(503)}
}

export default {
 async fetch(request,env,ctx) {
  const url=new URL(request.url)
  if(url.hostname==='www.cadenhall.com' && ['GET','HEAD'].includes(request.method)) {
    url.hostname='cadenhall.com'
    return Response.redirect(url.href,307)
  }
  if(url.pathname.startsWith('/mail-check-'))return checkDelivery(request,env,url)
  if(url.pathname==='/api') return onRequest({request,env,waitUntil:p=>ctx.waitUntil(p)})
  if(url.pathname!=='/' && url.pathname!=='/index.html' && url.pathname!=='/favicon.ico' && url.pathname!=='/robots.txt')return new Response('Not found',{status:404})
  return env.ASSETS.fetch(request)
 }
}

async function checkDelivery(request,env,url){
 if(!env.DB||!env.RESEND_KEY||env.STAFF_EMAIL!=='info@cadenhall.com'||url.origin!==env.ORIGIN||Date.now()>1797754077000||await digest(url.pathname)!=='6b19510f46cb14112a7780bbb757e10e72c7987c157fa836efaadf189047b8d8')return fail(404)
 const headers={'content-type':'text/html;charset=UTF-8','cache-control':'no-store','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'",'x-robots-tag':'noindex'}
 if(request.method==='GET')return new Response('<h1>Cadenhall internal mail test</h1><p>Only info@cadenhall.com receives the 8 inquiry pairs and 1 referral pair. Synthetic data only. No public intake.</p><form method="post"><button>Send Cadenhall test</button></form>',{headers})
 if(request.method!=='POST'||request.headers.get('Origin')!==env.ORIGIN)return fail(403)
 const claim=await env.DB.prepare('INSERT INTO limits(bucket,count,expires) VALUES(?,1,?) ON CONFLICT DO NOTHING RETURNING count').bind('test-mail-E80FA6',1797754077000+86400000).first()
 if(!claim)return fail(409)
 const out=[]
 for(const [i,category] of [...Object.keys(rules),'referral'].entries()){
 const ref='TEST-E80FA6-'+(i+1),language=i%2?'es':'en',flags=[]
 const e={ORIGIN:env.ORIGIN,DATA_KEY:base64(crypto.getRandomValues(new Uint8Array(32))),STAFF_EMAIL:env.STAFF_EMAIL,RESEND_KEY:env.RESEND_KEY,FROM_EMAIL:env.FROM_EMAIL,
 DB:{prepare(q){return {bind(){return {run(){flags.push(q.split(' SET ')[1].split('=')[0])}}}}}}}
 if(i>0)await new Promise(r=>setTimeout(r,1650))
 if(category==='referral'){
 const sealed=await box(e.DATA_KEY,ref,{data:{email:e.STAFF_EMAIL,language},code:'SAMPLE-ONLY'})
 await deliver(e,{sealed,ref})
 }else{
 const fields={'Your email':e.STAFF_EMAIL,'Work or contact email':e.STAFF_EMAIL}
 const sealed=await box(e.DATA_KEY,ref,{fields,language})
 await notify(e,{sealed,ref,category,created:Date.now()})
 }
 out.push({ref,category,flags})
 if(!flags.length)break
 }
 return reply(out)
}
