process.chdir(__dirname)
const fs=require('fs'),express=require('express'),app=express(),random=()=>require('crypto').randomBytes(24).toString('hex')
const origin=process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL
const port=Number(process.env.PORT || 3847)
const hosted=Boolean(origin)
// mode démo : le bureau s'ouvre sans code (DEMO_OPEN=1). À n'utiliser qu'avec des données fictives.
const open=process.env.DEMO_OPEN==='1'
if (hosted && (new URL(origin).protocol!=='https:' || new URL(origin).origin!==origin || !(open||process.env.ADMIN_CODE?.length>=16))) {
  throw new Error('URL HTTPS sans barre finale et code bureau de 16 caractères minimum requis')
}
if (process.env.RENDER && !hosted) throw new Error('URL publique manquante')
const ip=()=>Object.values(require('os').networkInterfaces()).flat().find(x=>x.family==='IPv4'&&!x.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address))?.address||'localhost'
const {types,checklist,fields}=require('./knowledge')
const B=require('./bureau'),A=require('./intelligence'),AI=require('./analysis-api')
fs.mkdirSync('private',{recursive:true,mode:448})
const path='private/data.json',db=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):{cases:[],links:{},pwd:random().slice(0,12)}
function save(){fs.writeFileSync(path+'.tmp',JSON.stringify(db));fs.renameSync(path+'.tmp',path)}
function log(c,msg){c.history.unshift(new Date().toLocaleString('fr-FR')+' · '+msg);save()}
function add(client,type,port,mode=types[type].modes[0],options=[],input={}){let c={schema:3,mode,step:0,client,type,port,id:'DZ-'+(2401+db.cases.length),docs:B.docs(type,mode,options),history:[]};B.init(c,{...input,client});db.cases.unshift(c);log(c,'Ouverture du dossier');return c}
if(!db.cases.length){
add('Nour Emballages','Import marchandises','Béjaïa')
add('Tell Dattes','Export','Oran')
add('Atlas Auto','Import véhicule','Alger')}
for(const c of db.cases)if(c.step===undefined){
const old=c.docs
if(c.type==='Import maritime')c.type='Import marchandises'
c.mode=types[c.type].modes[0];c.step=0
c.docs=checklist(c.type,c.mode)
old.forEach((d,i)=>{
let k=i===2?c.docs.length-1:i
if(c.type==='Import véhicule'&&i===2){if(!d.file)return;k=c.docs.length;c.docs.push({name:'Ancien connaissement',office:true})}
Object.assign(c.docs[k],{...d,name:c.docs[k].name})})
if(c.docs.some(d=>!d.file))c.done=false
log(c,'Modèle actualisé · transport à confirmer')}
for(let c of db.cases)if(!c.schema){
const map={'Import marchandises':[0,1,3,4,5],Export:[0,2,3,4]}[c.type]
if(map)c.step=map[c.step]??0
c.schema=3;save()}
for(let c of db.cases)B.init(c)
save()
const archived=c=>c.step===types[c.type].steps.length-1
const sessions=new Map()
app.use(express.json(),(q,r,next)=>{
r.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'"})
if(q.method==='POST'&&q.headers['x-transit']!=='1')return r.sendStatus(403)
q.bureau=hosted ? true : ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(q.ip)&&['localhost','127.0.0.1'].includes(q.hostname)
q.sid=q.headers.cookie?.match(/sid=(\w+)/)?.[1]
q.admin=q.bureau&&(open||sessions.get(q.sid)>Date.now())
q.token=q.headers['x-link']
if(q.token){q.admin=false;let l=db.links[q.token];if(!l||!(l.exp>Date.now()))return r.status(410).send('Lien expiré ou révoqué');q.link=l}
next()})
app.get('/',(q,r)=>r.sendFile(__dirname+'/index.html'))
for(const [url,file] of Object.entries({'/pdf.mjs':'pdfjs-dist/legacy/build/pdf.min.mjs','/pdf.worker.mjs':'pdfjs-dist/legacy/build/pdf.worker.min.mjs','/writer.js':'pdf-lib/dist/pdf-lib.min.js'}))app.get(url,(q,r)=>r.sendFile(__dirname+'/node_modules/'+file))
app.use('/fonts',express.static(__dirname+'/node_modules/pdfjs-dist/standard_fonts'))
app.get('/desk.js',(q,r)=>r.sendFile(__dirname+'/desk.js'))
for(const f of ['transit-mark.png','favicon.png','apple-touch-icon.png','transit-wordmark-navy.png','transit-wordmark-white.png','transit-poster.png','transit-poster.pdf','transit-deck.pdf','deck-cover.jpg','deck-app.jpg'])app.get('/brand/'+f,(q,r)=>r.sendFile(__dirname+'/brand/'+f))
// Présentation publique (pitch deck + affiche) : accessible sans connexion
app.get('/presentation',(q,r)=>r.sendFile(__dirname+'/presentation.html'))
app.get('/desk.css',(q,r)=>r.sendFile(__dirname+'/desk.css'))
app.get('/manrope.woff2',(q,r)=>r.sendFile(__dirname+'/node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'))
app.get('/assistant.js',(q,r)=>r.sendFile(__dirname+'/assistant.js'))
app.get('/assistant.css',(q,r)=>r.sendFile(__dirname+'/assistant.css'))
app.get('/editor.js',(q,r)=>r.sendFile(__dirname+'/editor.js'))
app.get('/icons.js',(q,r)=>r.sendFile(__dirname+'/node_modules/lucide/dist/umd/lucide.min.js'))
app.post('/login',(q,r)=>{if(!q.bureau||!open&&q.body?.password!==(hosted?process.env.ADMIN_CODE:db.pwd))return r.status(403).send('Accès refusé. Vérifiez le code du bureau.')
let id=random();sessions.set(id,Date.now()+28800000);r.cookie('sid',id,{secure:hosted,httpOnly:true,sameSite:'strict'}).json(true)})
app.post('/logout',(q,r)=>{sessions.delete(q.sid);r.json(true)})
app.use((q,r,next)=>q.admin||q.link?next():r.sendStatus(401))
AI.install(app,{db,save,log,random,archived})
app.get('/data',(q,r)=>{
let cs=db.cases.filter(c=>q.admin||c.id===q.link.id).map(c=>{
const review=B.inspect(c,{aliases:db.aliases||[]})
if(q.admin)return {...c,...review,identity:AI.pack(c,db),fields:B.form(c.type)}
return {id:c.id,type:c.type,step:c.step,client:c.client,mode:c.mode,port:c.port,customs:c.customs,logistics:c.logistics,status:review.status,docs:c.docs.map((d,index)=>({name:d.name,file:!!d.file,office:d.office,requestNote:d.requestNote,index})).filter(d=>!d.office||q.link.mode==='scan')}})
r.json({cases:cs,rules:B.rules,models:types,types:Object.keys(types),mode:q.link?.mode})})
app.post('/create',(q,r)=>{let {client,type,port}=q.body
if(!q.admin||!Object.hasOwn(types,type)||!client?.trim()||!port?.trim())return r.sendStatus(400)
let {mode,options=[]}=q.body
if(!types[type].modes.includes(mode)||!Array.isArray(options))return r.sendStatus(400)
r.json(add(client,type,port,mode,options,q.body).id)})
app.use('/c/:id',(q,r,next)=>{q.c=db.cases.find(c=>c.id===q.params.id);if(!q.c||(!q.admin&&q.link.id!==q.c.id))return r.sendStatus(403);next()})
app.post('/c/:id/:op',async(q,r,next)=>{
let c=q.c,op=q.params.op
if(op==='upload')return next()
if(!q.admin)return r.sendStatus(403)
if(archived(c)&&!['step','revoke'].includes(op))return r.status(409).send('Réouvrir le dossier avant modification')
if(op==='tracking'){
const {logistics,customs,comment}=q.body
if(!B.rules.logistics.includes(logistics)||!B.rules.customs.includes(customs))return r.sendStatus(400)
const changes=[]
if(c.logistics!==logistics)changes.push('Transport · '+c.logistics+' → '+logistics)
if(c.customs!==customs)changes.push('Douane · '+c.customs+' → '+customs)
if(comment?.trim())changes.push(comment.trim().slice(0,200))
c.logistics=logistics;c.customs=customs
if(changes.length)log(c,changes.join(' / '))
return r.json(true)}
if(op==='transport'||op==='customs'){
let key=op==='transport'?'logistics':'customs',value=B.rules[key][q.body.index]
if(!value)return r.sendStatus(400)
c[key]=value;log(c,value)}
if(['owner','exempt'].includes(op)){
let n=q.body.index,d=c.docs[n]
if(!Number.isInteger(n)||!d||d.file||op==='exempt'&&(c.docs.length<2||!q.body.reason?.trim()))return r.status(409).send('Impossible de modifier cette pièce')
for(let [k,v] of Object.entries(db.links))if(v.id===c.id)delete db.links[k]
if(op==='owner'){d.office=!d.office;log(c,d.name+' · attribution '+(d.office?'bureau':'client'))}
else {c.docs.splice(n,1);log(c,d.name+' · non applicable · '+q.body.reason.slice(0,200))}}
if(op==='extra'){
let name=String(q.body.name||'').trim().slice(0,90)
if(!name||/[\\/<>]/.test(name)||c.docs.some(d=>d.name===name))return r.status(400).send('Nom de pièce invalide ou déjà présent')
c.docs.push({name,office:!!q.body.office});c.done=false;log(c,'Ajout · '+name)}
if(op==='info'){
const info={}
for(const k of Object.keys(B.form(c.type)))info[k]=String(q.body[k]||'').trim().slice(0,140)
if(info.code&&!/^\d{10}$/.test(info.code))return r.status(400).send('Code tarifaire attendu sur 10 chiffres')
c.info={...c.info,...info};c.done=false;log(c,'Fiche opérateur et marchandise actualisée')}
if(op==='step'){
let steps=types[c.type].steps,n=q.body.index
if(!Number.isInteger(n)||!steps[n])return r.sendStatus(400)
if(n===steps.length-1){
if(!c.done)return r.status(409).send('Validez les pièces avant de clôturer')
for(let [k,v] of Object.entries(db.links))if(v.id===c.id)delete db.links[k]}
c.step=n;log(c,'Étape · '+steps[n])}
if(op==='share'){
let mode=q.body.mode;if(!['view','drop','scan'].includes(mode))return r.sendStatus(400)
let token=random(),url=(origin || 'http://'+ip()+':'+port)+'/#'+token
db.links[token]={id:c.id,mode,exp:Date.now()+(mode==='scan'?600000:86400000)};save()
return r.json({url,qr:await require('qrcode').toDataURL(url,{width:250})})}
if(op==='revoke'){for(let [k,v] of Object.entries(db.links))if(v.id===c.id)delete db.links[k];log(c,'Liens désactivés')}
if(op==='approve'){
if(c.docs.some(d=>!d.file))return r.status(409).send('Pièces manquantes')
let reason=String(q.body.reason||'').trim().slice(0,220)
if(B.inspect(c,{aliases:db.aliases||[]}).alerts.length&&!reason)return r.status(409).send('Justification requise pour les écarts')
c.done=true;log(c,'Contrôle interne validé '+reason)}
if(op==='request'&&c.docs[q.body.index]){let d=c.docs[q.body.index];if(d.file)d.versions=[...(d.versions||[]),d.file]
for(const key of ['file','vin','values','hash','warnings','evidence','corrections'])delete d[key]
d.requestNote=String(q.body.note||'').slice(0,400);c.done=false;log(c,'Nouvelle pièce demandée · '+d.name)}
r.json(true)})
app.post('/c/:id/upload',require('multer')({limits:{fileSize:12582912,files:1,fields:2}}).single('file'),async(q,r)=>{
let c=q.c,d=c.docs[Number(q.body.index)]
if(archived(c)||!d||!q.file||q.link?.mode==='view'||(d.office&&q.link?.mode==="drop")||(q.link&&d.file))return r.sendStatus(403)
let buf=q.file.buffer,pdf=buf.subarray(0,5).toString()==='%PDF-',old=d.file
let analysis=await A.scan(buf),ext=analysis.ext
if(archived(c)||!c.docs.includes(d)||old!==d.file||q.link&&!(db.links[q.token]?.exp>Date.now()))return r.sendStatus(409)
if(d.file)d.versions=[...(d.versions||[]),d.file]
Object.assign(d,A.combine(analysis.pages),{hash:analysis.hash,requestNote:'',corrections:{},source:''})
d.file=random()+ext;fs.writeFileSync('private/'+d.file,buf)
d.size=buf.length;d.original=q.file.size;c.done=false
log(c,d.name+' · '+(q.link?.mode==='drop'?'dépôt client':'bureau')+' · '+Math.ceil(buf.length/1024)+' Ko');r.json(true)})
app.get('/c/:id/file/:i',(q,r)=>{let d=q.c.docs[Number(q.params.i)];if(!q.admin||!d?.file)return r.sendStatus(403);r.download(__dirname+'/private/'+d.file,d.name.replaceAll('/','-')+require('path').extname(d.file))})
app.get('/c/:id/zip',(q,r)=>{if(!q.admin)return r.sendStatus(403);let z=require('archiver')('zip');r.attachment(q.c.id+'.zip');z.pipe(r);q.c.docs.forEach(d=>{if(d.file)z.file('private/'+d.file,{name:d.name.replaceAll('/','-')+require('path').extname(d.file)})});z.finalize()})
app.use((e,q,r,n)=>{console.error(e.message);r.status(400).send('Lecture impossible. Essayez un PDF non protégé, JPG ou PNG de moins de 12 Mo.')})
app.listen(port,process.env.BIND_ADDRESS || '0.0.0.0',()=>console.log((hosted ? origin : 'http://localhost:'+port+(open?'':' · Code bureau '+db.pwd)+' · Wi-Fi '+ip())+(open?' · mode démo : bureau ouvert sans code':'')))
