const fs=require('fs'),sharp=require('sharp'),path=require('path'),B=require('./bureau')
const {createCanvas}=require('@napi-rs/canvas')
const hash=b=>require('crypto').createHash('sha256').update(b).digest('hex')
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\s+/g,' ').trim()
const nameKey=s=>norm(s).replace(/\b(SARL|EURL|SPA|LTD|LLC)\b/g,'').replace(/[^\p{L}\d]/gu,'')
const labels=[
['proforma',/PRO[ -]?FORMA/],['packing',/PACKING LIST|LISTE DE COLISAGE|قائمة التعبئة/],
['bill',/BILL OF LADING|CONNAISSEMENT|SEA WAYBILL|بوليصة الشحن/],
['air',/AIR WAYBILL|LETTRE DE TRANSPORT AERIEN|\bAWB\b/],['road',/LETTRE DE VOITURE|\bCMR\b/],
['origin',/CERTIFICATE OF ORIGIN|CERTIFICAT D.ORIGINE|شهادة المنشأ|^ORIGINE$/],
['bank',/DOMICILIATION|BANK DOMICILE|التوطين البنكي/],['insurance',/ASSURANCE|INSURANCE CERTIFICATE/],
['registration',/CARTE GRISE|IMMATRICULATION|REGISTRATION CERTIFICATE/],
['residence',/CERTIFICAT DE RESIDENCE|^RESIDENCE$/],['identity',/PIECE D.IDENTITE|CARTE NATIONALE|^IDENTITE$/],
['expert',/EXPERTISE/],['condition',/BON FONCTIONNEMENT/],['invoice',/\b(FACTURE|INVOICE)\b|فاتورة/],
['customs',/DECLARATION D.EXPORTATION|DECLARATION DOUANIERE/]]
const classify=t=>labels.find(([,re])=>re.test(norm(t)))?.[0]||''
const map={client:'client',fournisseur:'supplier',NIF:'nif',produit:'product',origine:'origin',destination:'dest',colis:'packages',brut:'gross',net:'net',conteneur:'container',Incoterm:'incoterm',transport:'transport',départ:'departure',arrivée:'arrival',montant:'value',scellé:'seal',transporteur:'carrier',devise:'currency',quantité:'quantity',VIN:'vin',facture:'invoice'}
const strings={
client:/^(?:CLIENT|IMPORTATEUR|CONSIGNEE|BUYER|ACHETEUR|DESTINATAIRE|المستورد)\s*[:\-]\s*(.+)/,
fournisseur:/^(?:FOURNISSEUR|SUPPLIER|SELLER|VENDEUR|المورد)\s*[:\-]\s*(.+)/,
produit:/^(?:MARCHANDISE|PRODUIT|GOODS|DESCRIPTION OF GOODS|البضاعة)\s*[:\-]\s*(.+)/,
origine:/^(?:ORIGINE|PAYS D.ORIGINE|COUNTRY OF ORIGIN|ORIGIN|بلد المنشأ)\s*[:\-]\s*(.+)/,
destination:/^(?:DESTINATION|PAYS DE DESTINATION|COUNTRY OF DESTINATION)\s*[:\-]\s*(.+)/,
transport:/^(?:B\/L|BL|AWB|CMR|BILL OF LADING)(?:\s*(?:NO\.?|N°|NUMBER))?\s*[:#-]\s*([\w/-]+)/,
départ:/^(?:PORT OF LOADING|PORT DE DEPART|DEPART|POL)\s*[:\-]\s*(.+)/,
arrivée:/^(?:PORT OF DISCHARGE|PORT D.ARRIVEE|ARRIVEE|POD)\s*[:\-]\s*(.+)/,
montant:/^(?:MONTANT|GRAND TOTAL|INVOICE TOTAL|TOTAL TTC|TOTAL)\s*[:\-]\s*(?:USD|EUR|DZD|CNY)?\s*([\d., ]+)/,
facture:/^(?:FACTURE|INVOICE)(?:\s*(?:NO\.?|N°|NUMBER))?\s*[:#-]\s*([\w/-]+)/,
scellé:/^(?:SEAL|SCELLE)\s*[:\-]\s*([\w/-]+)/,
transporteur:/^(?:CARRIER|TRANSPORTEUR)\s*[:\-]\s*(.+)/,
VIN:/\b([A-HJ-NPR-Z0-9]{17})\b/}
function number(s){
s=s.trim().replace(/\s/g,'')
if(/^\d{1,3}([,.]\d{3})+[,.]\d{1,2}$/.test(s))s=s.replace(/[,.](?=\d{3}(?:[.,]|$))/g,'')
return Number(s.replace(',','.'))}
function parse(t){
let s=norm(t).replace('الوزن الإجمالي','GROSS WEIGHT').replace('الوزن الصافي','NET WEIGHT').replace('عدد الطرود','COLIS').replace(/كغ|كجم/g,'KG')
let vals=B.extract(s)
for(let [k,re] of Object.entries(strings)){
let m=s.match(re)
if(m){let value=m[1].trim().slice(0,120);if(k==='montant')value=number(value)
if(value!==''&&value!=null&&!Number.isNaN(value))vals[k]=value}}
if(vals.VIN&&/^\d+$/.test(vals.VIN))delete vals.VIN
for(let [k,re] of [['brut',/(?:POIDS BRUT|GROSS WEIGHT|G\.W\.)/],['net',/(?:POIDS NET|NET WEIGHT|N\.W\.)/]]){
let match=s.match(re)
if(!match)continue
let m=s.slice(match.index+match[0].length).match(/^\s*(?:\(KG\))?\s*[:=-]?\s*([\d., ]+?)\s*(KGS?|TONNES?|TONS?|T|G|LBS?)\b/)
if(m){let n=number(m[1]),factor=m[2][0]==='T'?1000:m[2]==='G'?.001:m[2].startsWith('LB')?.45359237:1
if(Number.isFinite(n))vals[k]=+(n*factor).toFixed(4)}
}
let q=s.match(/^(COLIS|PACKAGES|CARTONS|NOMBRE DE COLIS|QUANTITE|QUANTITY|QTY)\s*[:=-]?\s*(\d[\d .,]*)$/)
if(q)vals[/^Q/.test(q[1])?'quantité':'colis']=Number(q[2].replace(/\D/g,''))
return vals}
let worker,queue=Promise.resolve()
function ocr(buf){
const job=queue.then(async()=>{
if(!worker){
const dir=path.resolve('private/lang');fs.mkdirSync(dir,{recursive:true})
for(let l of ['fra','eng','ara'])fs.copyFileSync('node_modules/@tesseract.js-data/'+l+'/4.0.0_best_int/'+l+'.traineddata.gz',dir+'/'+l+'.traineddata.gz')
worker=await require('tesseract.js').createWorker('fra+eng+ara',1,{langPath:dir,cacheMethod:'none'})}
return (await worker.recognize(buf,{}, {text:true,blocks:true})).data})
queue=job.catch(()=>{});return job}
async function open(buf){
let pdf=buf.subarray(0,5).toString()==='%PDF-'
if(!pdf){
const image=sharp(buf,{limitInputPixels:52000000}),format=(await image.metadata()).format
if(!['png','jpeg','webp'].includes(format))throw Error('Format non pris en charge')
return {n:1,ext:format==='jpeg'?'.jpg':'.'+format,close:()=>{},image:async()=>image.rotate().resize({width:2000,height:2000,fit:'inside',withoutEnlargement:true}).png().toBuffer()}}
const lib=await import('pdfjs-dist/legacy/build/pdf.mjs')
const task=lib.getDocument({data:new Uint8Array(buf),standardFontDataUrl:path.resolve('node_modules/pdfjs-dist/standard_fonts')+'/',isEvalSupported:false})
const doc=await task.promise
return {n:doc.numPages,ext:'.pdf',close:()=>task.destroy(),async native(i){
let p=await doc.getPage(i),v=p.getViewport({scale:1}),items=(await p.getTextContent()).items.filter(x=>x.str?.trim()),rows=[]
for(let x of items){
let [a,b]=v.convertToViewportPoint(x.transform[4],x.transform[5]),h=Math.max(6,x.height)
let row=rows.at(-1)
if(row&&Math.abs(row.baseline-b)<h*.35){row.text+=' '+x.str;row.box[2]=Math.max(row.box[2],(a+x.width)/v.width);row.box[0]=Math.min(row.box[0],a/v.width)}
else rows.push({text:x.str,baseline:b,box:[a/v.width,(b-h)/v.height,(a+x.width)/v.width,(b+h*.26)/v.height]})}
return rows},async image(i){
let p=await doc.getPage(i),v=p.getViewport({scale:1}),view=p.getViewport({scale:1900/Math.max(v.width,v.height)})
let canvas=createCanvas(Math.max(1,Math.ceil(view.width)),Math.max(1,Math.ceil(view.height)))
await p.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise
let b=canvas.toBuffer('image/png');p.cleanup();return b}}}
async function scan(buf,max=40){
const doc=await open(buf),pages=[]
try{
if(doc.n>max)throw Error('Limite dépassée · 40 pages par lot')
for(let page=1;page<=doc.n;page++){
let rows=doc.native?await doc.native(page):[],confidence=null
if(rows.map(x=>x.text).join('').trim().length<12){
let png=await doc.image(page),{width:w,height:h}=await sharp(png).metadata(),result=await ocr(png)
let lines=(result.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines)).map(l=>({text:l.text.trim(),confidence:l.confidence,box:[l.bbox.x0/w,l.bbox.y0/h,l.bbox.x1/w,l.bbox.y1/h]}))
if(lines.length||!rows.length){rows=lines;confidence=result.confidence}}
let values={},evidence={},warnings=[],kind='',chars=0
for(let row of rows){
chars+=row.text.length
if(!kind&&chars<650)kind=classify(row.text)
for(let [key,v] of Object.entries(parse(row.text))){
if(key in values){if(values[key]!==v)warnings.push('Plusieurs valeurs · '+key);continue}
values[key]=v;evidence[key]={box:row.box,confidence:row.confidence,line:row.text.slice(0,160)}
if(row.confidence!=null&&row.confidence<72)warnings.push('Lecture incertaine · '+key)}}
if(!chars||confidence!=null&&confidence<55)warnings.push('Page blanche ou peu lisible')
pages.push({page,kind,values,evidence,confidence,chars,warnings:[...new Set(warnings)]})}
return {pages,ext:doc.ext,hash:hash(buf)}
}finally{await doc.close()}}
function combine(pages){
let values={},evidence={},warnings=[],chars=0
pages.forEach((p,i)=>{
chars+=p.chars;warnings.push(...p.warnings)
for(let [k,v] of Object.entries(p.values)){
if(k in values){if(v!==values[k])warnings.push('Valeurs multiples · '+k);continue}
values[k]=v;evidence[k]={...p.evidence[k],page:i+1}}})
return {values,evidence,warnings:[...new Set(warnings)],chars,vin:values.VIN||null,kind:pages.find(p=>p.kind)?.kind||'',pages:pages.length}}
async function photo(buf,n){const doc=await open(buf)
try{return await sharp(await doc.image(n)).resize({width:1150,height:1550,fit:'inside',withoutEnlargement:true}).jpeg({quality:88}).toBuffer()}finally{await doc.close()}}
module.exports={scan,combine,photo,hash,norm,map,nameKey,classify}
