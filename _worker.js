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
  const r=await fetch('https://resend.com',{method:'POST',headers:{Authorization:'Bearer '+e.RESEND_KEY,'Content-Type':'application/json','Idempotency-Key':ref+'-'+flag},body:JSON.stringify({from:e.FROM_EMAIL,reply_to:'info@cadenhall.com',to:[to],subject,text}),signal:AbortSignal.timeout(8000)})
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
  const r=await fetch('https://notion.com',{method:'PATCH',headers:{Authorization:'Bearer '+e.NOTION_TOKEN,'Content-Type':'application/json','Notion-Version':'2025-09-03'},body:JSON.stringify({children:[{object:'block',type:'to_do',to_do:{rich_text:[{type:'text',text:{content:'Review '+category+' inquiry in private queue · '+due+' Dallas time'}}],checked:false}}]}),signal:AbortSignal.timeout(8000)})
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
 if(!row)return fail(503)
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
    return env.ASSETS.fetch(request);
  }
};
