const A=require('./intelligence'),B=require('./bureau'),M=require('./match'),E=require('./embed'),fs=require('fs'),{types}=require('./knowledge'),{PDFDocument}=require('pdf-lib')
const drafts=new Map()
setInterval(()=>{for(const [k,v] of drafts)if(v.expires<Date.now())drafts.delete(k)},60000).unref()
const clean=x=>String(x??'').trim().slice(0,140)
const fail=(r,msg)=>r.status(409).send(msg)
const allowed=new Set(Object.values(A.map))
function pack(c,db){
const issues=[]
for(const d of c.docs.filter(x=>x.file)){
const v=d.values||{},wrong=[]
const party=c.type==='Export'?v.fournisseur:v.client
if(party&&M.sameName(party,c.client,db.aliases||[]).verdict==='different')wrong.push('client '+party)
if(v.NIF&&c.info.nif&&v.NIF!==c.info.nif)wrong.push('NIF '+v.NIF)
if(v.transport&&c.info.transport&&A.norm(c.info.transport)!==A.norm(v.transport))wrong.push('transport '+v.transport)
const matches=db.cases.filter(x=>x.id!==c.id&&((v.NIF&&x.info.nif===v.NIF)||(v.client&&A.nameKey(x.client)===A.nameKey(v.client)&&A.nameKey(x.client)!==A.nameKey(c.client))||x.docs.some(p=>p.file&&(v.VIN&&p.vin===v.VIN||v.conteneur&&p.values?.conteneur===v.conteneur||d.hash&&p.hash===d.hash))))
if(wrong.length||matches.length)issues.push({name:d.name,wrong,matches:matches.map(x=>({id:x.id,client:x.client}))})}
return issues}
function install(app,{db,save,log,random,archived}){
app.use('/analysis',(q,r,next)=>q.admin?next():r.sendStatus(403))
const upload=require('multer')({limits:{files:12,fileSize:12582912,fields:1}}).array('files',12)
app.post('/analysis/start',upload,async(q,r)=>{
let files=q.files||[],existing=db.cases.find(x=>x.id===q.body.existing)
if(existing)files=existing.docs.filter(d=>d.file).map(d=>({originalname:d.name+require('path').extname(d.file),buffer:fs.readFileSync('private/'+d.file),name:d.name}))
if(!files.length||files.length>12||files.reduce((a,x)=>a+x.buffer.length,0)>36*1024*1024)return fail(r,'Sélectionnez jusqu’à 12 fichiers et 36 Mo au total.')
let remaining=40,out=[]
for(let file of files){
try{
let result=await A.scan(file.buffer,remaining)
remaining-=result.pages.length
out.push({...result,buf:file.buffer,source:file.name,title:file.name?file.originalname:Buffer.from(file.originalname,'latin1').toString('utf8')})
}catch(e){return fail(r,'Lecture impossible · '+file.originalname+' · vérifiez le format et la limite de 40 pages par lot.')}}
const key=random()
if(drafts.size>=5)drafts.delete(drafts.keys().next().value)
drafts.set(key,{files:out,sid:q.sid,expires:Date.now()+20*60000})
r.json({key,files:out.map(({buf,...x})=>x),map:A.map})})
app.get('/analysis/page/:key/:f/:n',async(q,r)=>{
let file
if(q.params.key.startsWith('DZ-'))file=db.cases.find(c=>c.id===q.params.key)?.docs[+q.params.f]?.file
let draft=drafts.get(q.params.key)
let buf=file?fs.readFileSync('private/'+file):draft?.sid===q.sid?draft.files[+q.params.f]?.buf:null
if(!buf)return r.sendStatus(404)
r.type('jpg').send(await A.photo(buf,+q.params.n))})
app.post('/analysis/commit',async(q,r)=>{
const {key,groups,client,type,port,mode,id,info,override}=q.body
let draft=drafts.get(key)
if(!draft||draft.sid!==q.sid||draft.locked||draft.expires<Date.now())return fail(r,'Analyse expirée ou déjà enregistrée. Relancez la lecture.')
let current=id&&db.cases.find(c=>c.id===id)
if(id&&(!current||archived(current)))return fail(r,'Dossier indisponible')
if(!current&&(!clean(client)||!clean(port)||!Object.hasOwn(types,type)||!types[type].modes.includes(mode)))return fail(r,'Vérifiez le client, le port et le type de dossier.')
if(!Array.isArray(groups)||!groups.length||groups.length>40)return fail(r,'Sélectionnez au moins une pièce.')
draft.locked=true
try{
let c=current?structuredClone(current):{schema:3,client:clean(client),type,port:clean(port),mode,step:0,docs:B.docs(type,mode,[]),history:[]}
if(!current)B.init(c,{client})
if(info?.client&&current&&clean(info.client)!==current.client)return fail(r,'Client verrouillé sur ce dossier.')
const before=JSON.stringify(current)
for(const [k,v] of Object.entries(info||{}))if(k!=='client'&&allowed.has(k)&&clean(v))c.info[k]=clean(v)
let writes=[],seen=new Set(),used=new Set()
for(const g of groups){
let file=draft.files[g.f],name=clean(g.name)
if(!file||!name||/[\\<>\x00-\x1f]/.test(name)||seen.has(A.norm(name)))return fail(r,'Chaque pièce doit avoir un nom distinct. Regroupez les pages ou renommez la pièce.')
seen.add(A.norm(name))
let selected=g.pages.map(i=>{
if(!Number.isInteger(i)||!file.pages[i]||used.has(g.f+':'+i))throw Error('Pages invalides')
used.add(g.f+':'+i);return file.pages[i]})
if(!selected.length)throw Error('Page absente')
let d=c.docs.find(x=>x.name===name)
if(d?.file&&d.file!==g.replace)return fail(r,'Confirmez le remplacement de '+name)
if(!d){d={name,office:!!g.office};c.docs.push(d)}
let buf=file.buf
if(selected.length!==file.pages.length||g.pages.some((x,i)=>x!==i)){
const pdf=await PDFDocument.load(buf),piece=await PDFDocument.create()
for(const p of await piece.copyPages(pdf,g.pages))piece.addPage(p)
buf=Buffer.from(await piece.save())}
let result=A.combine(selected)
const party=c.type==='Export'?result.values.fournisseur:result.values.client
if(party&&M.sameName(party,c.client,db.aliases||[]).verdict==='different'&&!override)return fail(r,'Client différent sur '+name+'. Vérifiez le dossier avant de confirmer.')
if(result.values.NIF&&c.info.nif&&c.info.nif!==result.values.NIF&&!override)return fail(r,'NIF différent. Vérifiez le dossier.')
if(d.file&&d.hash!==A.hash(buf))d.versions=[...(d.versions||[]),d.file]
const identical=d.hash===A.hash(buf)&&d.file
if(identical&&d.corrections)for(let key of Object.keys(d.corrections)){if(d.values?.[key]!=null)result.values[key]=d.values[key]}
if(result.values.VIN)result.vin=result.values.VIN
result.goods=await E.goods(result.values.produit).catch(()=>null)
Object.assign(d,result,{file:identical||random()+file.ext,size:buf.length,original:buf.length,hash:A.hash(buf),source:file.title,corrections:identical?d.corrections||{}:{},requestNote:''})
if(!identical)writes.push([d.file,buf])}
if(current&&before!==JSON.stringify(current))return fail(r,'Dossier modifié pendant la lecture. Rechargez-le.')
if(!current)c.id='DZ-'+(2401+db.cases.length)
for(let [name,b] of writes)fs.writeFileSync('private/'+name,b)
c.done=false
if(current)Object.assign(current,c);else db.cases.unshift(c)
log(current||c,'Analyse validée · '+groups.length+' pièce(s) · '+used.size+' page(s)'+(override?' · attribution confirmée':''))
drafts.delete(key);r.json(c.id)
}finally{draft.locked=false}})
// Le bureau confirme qu’un nom écrit autrement désigne la même société : Transit s’en souvient.
app.post('/analysis/alias',(q,r)=>{
let [a,b]=[q.body?.a,q.body?.b].map(x=>M.tokens(x).join(' '))
if(!a||!b||a===b)return fail(r,'Noms à rapprocher invalides')
db.aliases??=[];if(!db.aliases.some(([x,y])=>x===a&&y===b||x===b&&y===a))db.aliases.push([a,b])
save();r.json(true)})
// Au démarrage : calcule la famille de marchandise des pièces déjà enregistrées.
setTimeout(async()=>{let n=0
for(const c of db.cases)for(const d of c.docs)if(d.file&&d.values?.produit&&!d.goods?.vec){d.goods=await E.goods(d.values.produit).catch(()=>null);if(d.goods)n++}
if(n){save();console.log('Familles de marchandises calculées · '+n+' pièce(s)')}},3000).unref()
app.post('/analysis/correct',(q,r)=>{
let {id,index,key,value,file}=q.body,c=db.cases.find(x=>x.id===id),d=c?.docs[index]
if(!d?.file||d.file!==file||archived(c)||!Object.hasOwn(A.map,key))return fail(r,'Rechargez le dossier.')
let old=d.values?.[key]??d.vin,newValue=clean(value)
if(key!=='VIN'&&d.values?.[key]==null||!newValue)return fail(r,'Champ non disponible')
if(['colis','quantité','brut','net','montant'].includes(key)){
newValue=Number(newValue.replace(/\s/g,'').replace(',','.'))
if(!Number.isFinite(newValue)||newValue<0)return fail(r,'Valeur numérique attendue')}
d.values??={};d.corrections??={};d.corrections[key]??=old
d.values[key]=newValue;if(key==='VIN')d.vin=newValue
if(key==='produit')E.goods(newValue).then(g=>{d.goods=g;save()}).catch(()=>{})
c.done=false;log(c,'Correction de lecture · '+d.name+' · '+key+' · '+old+' → '+newValue)
r.json(true)})
}
module.exports={install,pack}
