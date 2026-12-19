const fs=require('fs'),sharp=require('sharp'),path=require('path'),B=require('./bureau')
const {createCanvas}=require('@napi-rs/canvas')
const hash=b=>require('crypto').createHash('sha256').update(b).digest('hex')
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\s+/g,' ').trim().normalize('NFC')
const nameKey=s=>norm(s).replace(/\b(SARL|EURL|SPA|LTD|LLC)\b/g,'').replace(/[^\p{L}\d]/gu,'')
const labels=[
['proforma',/PRO[ -]?FORMA/],['packing',/PACKING LIST|LISTE DE COLISAGE|قائمة التعبئة/],
['bill',/BILL OF LADING|CONNAISSEMENT|SEA WAYBILL|بوليصة الشحن/],
['air',/AIR WAYBILL|LETTRE DE TRANSPORT AERIEN|\bAWB\b/],['road',/LETTRE DE VOITURE|\bCMR\b/],
['origin',/CERTIFICATE OF ORIGIN|CERTIFICAT D.ORIGINE|شهادة المنشأ|^ORIGINE$/],
['bank',/DOMICILIATION|BANK DOMICILE|التوطين البنكي/],['insurance',/^(?:\S+\s+){0,4}(?:ASSURANCE|INSURANCE)\b(?:\s+\S+){0,4}$|CERTIFICAT D.ASSURANCE|INSURANCE CERTIFICATE/],
['registration',/CARTE GRISE|IMMATRICULATION|REGISTRATION CERTIFICATE/],
['residence',/CERTIFICAT DE RESIDENCE|^RESIDENCE$/],['identity',/PIECE D.IDENTITE|CARTE NATIONALE|^IDENTITE$/],
['expert',/EXPERTISE/],['condition',/BON FONCTIONNEMENT/],['invoice',/\b(FACTURE|INVOICE)\b|فاتورة/],
['customs',/DECLARATION D.EXPORTATION|DECLARATION DOUANIERE/]]
const classify=t=>labels.find(([,re])=>re.test(norm(t)))?.[0]||''
const map={client:'client',fournisseur:'supplier',NIF:'nif',produit:'product',origine:'origin',destination:'dest',colis:'packages',brut:'gross',net:'net',conteneur:'container',Incoterm:'incoterm',transport:'transport',départ:'departure',arrivée:'arrival',montant:'value',scellé:'seal',transporteur:'carrier',devise:'currency',quantité:'quantity',VIN:'vin',facture:'invoice',tarif:'code'}
const strings={
client:/^(?:CLIENT|IMPORTATEUR|CONSIGNEE|BUYER|ACHETEUR|DESTINATAIRE|المستورد)\s*[:\-]\s*(.+)/,
notify:/^(?:NOTIFY(?: PARTY)?|PARTIE A NOTIFIER)\s*[:\-]\s*(.+)/,
fournisseur:/^(?:FOURNISSEUR|SUPPLIER|SELLER|VENDEUR|SHIPPER ?\/ ?EXPORTER|SHIPPER|EXPORTER|EXPORTATEUR|EXPEDITEUR|BENEFICIARY|المورد)\s*[:\-]\s*(.+)/,
produit:/^(?:MARCHANDISE|PRODUIT|GOODS|DESCRIPTION OF GOODS|البضاعة)\s*[:\-]\s*(.+)/,
origine:/^(?:ORIGINE|PAYS D.ORIGINE|COUNTRY OF ORIGIN|ORIGIN|بلد المنشأ)\s*[:\-]\s*([^.;]+)/,
destination:/^(?:DESTINATION|PAYS DE DESTINATION|COUNTRY OF DESTINATION)\s*[:\-]\s*(.+)/,
transport:/^(?:(?:B\/L|BL|AWB|CMR|BILL OF LADING)(?:\s*(?:NO\.?|N°|NUMBER))?\s*[:#-]\s*([\w/-]+)|(?:AIR WAYBILL|AWB|LTA)\b.*?\b(\d{3}[- ]\d{8})\b)/,
départ:/^(?:PORT OF LOADING|PORT DE DEPART|DEPART|POL)\s*[:\-]\s*(.+)/,
arrivée:/^(?:PORT OF DISCHARGE|PORT D.ARRIVEE|ARRIVEE|POD)\s*[:\-]\s*(.+)/,
montant:/^(?:MONTANT(?: TOTAL)?(?: HT| TTC)?|GRAND TOTAL|INVOICE TOTAL|TOTAL AMOUNT|TOTAL VALUE|AMOUNT|TOTAL TTC|TOTAL HT|NET A PAYER|TOTAL)\s*[:\-]\s*(?:USD|EUR|DZD|CNY|US\$|\$|€)?\s*(\d[\d., ]*)/,
tarif:/^(?:POSITION TARIFAIRE|HS CODE|HS|CODE SH|NOMENCLATURE|TARIFF CODE|CODE TARIFAIRE)\s*[:\-]\s*(\d[\d. ]{3,})/,
facture:/^(?:FACTURE|INVOICE)(?:\s*(?:NO\.?|N°|NUMBER))?\s*[:#-]\s*([\w/-]+)/,
scellé:/^(?:SEAL|SCELLE)\s*[:\-]\s*([\w/-]+)/,
transporteur:/^(?:CARRIER|TRANSPORTEUR)\s*[:\-]\s*(.+)/,
VIN:/\b([A-HJ-NPR-Z0-9]{17})\b/}
function number(s){
s=s.trim().replace(/\s/g,'')
if(/^\d{1,3}([,.]\d{3})+[,.]\d{1,2}$/.test(s))s=s.replace(/[,.](?=\d{3}(?:[.,]|$))/g,'')
else if(/^\d{1,3}(,\d{3})+$/.test(s))s=s.replace(/,/g,'')
return Number(s.replace(',','.'))}
const AR=[['الوزن الإجمالي','GROSS WEIGHT'],['الوزن الصافي','NET WEIGHT'],['عدد الطرود','COLIS']].map(([a,b])=>[norm(a),b])
const AFTER=/^\s*\)?\s*(?:CTNS?|CARTONS?|PKGS?|PACKAGES|COLIS|KGS?|PCS|PIECES|SETS|UNITS|M3|CBM|PALLETS?|BAGS)\b/
const PKG=/(?:^|[^\d.,\p{L}])(\d{1,3}(?:[ ,]\d{3})+|\d+)\s*\)?\s*(?:CTNS?|CARTONS?|PKGS?|PACKAGES|COLIS|PALLETS?|PALETTES?|BALES?|BAGS|SACS|CAISSES|CASES|DRUMS|FUTS)\b/u
// Nombres écrits en lettres (FR/EN) : « SAY TOTAL … EIGHTY-THREE THOUSAND … ONLY », « Arrêtée … à la somme de … »
const W={ONE:1,UN:1,UNE:1,TWO:2,DEUX:2,THREE:3,TROIS:3,FOUR:4,QUATRE:4,FIVE:5,CINQ:5,SIX:6,SEVEN:7,SEPT:7,EIGHT:8,HUIT:8,NINE:9,NEUF:9,TEN:10,DIX:10,ELEVEN:11,ONZE:11,TWELVE:12,DOUZE:12,THIRTEEN:13,TREIZE:13,FOURTEEN:14,QUATORZE:14,FIFTEEN:15,QUINZE:15,SIXTEEN:16,SEIZE:16,SEVENTEEN:17,EIGHTEEN:18,NINETEEN:19,TWENTY:20,VINGT:20,VINGTS:20,THIRTY:30,TRENTE:30,FORTY:40,QUARANTE:40,FIFTY:50,CINQUANTE:50,SIXTY:60,SOIXANTE:60,SEVENTY:70,EIGHTY:80,NINETY:90}
function inWords(s){
let total=0,cur=0,on=false
for(const w of s.replace(/-/g,' ').split(/\s+/)){
if(w in W){cur+=w.startsWith('VINGT')&&cur%100===4?76:W[w];on=true}
else if(w==='HUNDRED'||w==='CENT'||w==='CENTS'){cur=(cur||1)*100;on=true}
else if(w==='THOUSAND'||w==='MILLE'){total+=(cur||1)*1000;cur=0;on=true}
else if(w==='MILLION'||w==='MILLIONS'){total+=(cur||1)*1e6;cur=0;on=true}
else if(on&&(w==='AND'||w==='ET'))continue
else if(on)break}
return on?total+cur:null}
function parse(t){
let s=norm(t);for(const [a,b] of AR)s=s.replaceAll(a,b)
s=s.replace(/كغ|كجم/g,'KG').replace(/\b(?:[A-Z]\.){2,}[A-Z]?\.?/g,x=>x.replace(/\./g,''))
let vals=B.extract(s)
for(let k of ['brut','net','colis'])if(vals[k]!=null&&!(vals[k]>0))delete vals[k]
for(let [k,re] of Object.entries(strings)){
let m=s.match(re)
if(!m)continue
let value=(m[1]??m[2]).trim().slice(0,120)
if(k==='montant'){if(AFTER.test(s.slice(m.index+m[0].length)))continue;value=number(value)}
if(k==='tarif')value=value.replace(/[^\d]/g,'').slice(0,10)
if(value!==''&&value!=null&&!Number.isNaN(value))vals[k]=value}
// un VIN mêle lettres et chiffres (certains libellés font aussi 17 lettres) et commence par des lettres (code constructeur)
if(vals.VIN&&(/^\d+$/.test(vals.VIN)||(vals.VIN.match(/\d/g)||[]).length<4||!/^[A-Z]/.test(vals.VIN)))delete vals.VIN
for(let [k,re] of [['brut',/(?:POIDS BRUT|GROSS WEIGHT|GROSS WT|\bGW\b)/],['net',/(?:POIDS NET|NET WEIGHT|NET WT|\bNW\b)/]]){
let match=s.match(re)
if(!match)continue
let m=s.slice(match.index+match[0].length).match(/^\s*(?:TOTALE?\s*)?(?:\(KGS?\))?\s*[:=-]?\s*(\d[\d., ]*?)\s*(KGS?|KA|K9|TONNES?|TONS?|T|G|LBS?)\b/)
if(m){let n=number(m[1]),factor=m[2][0]==='T'?1000:m[2]==='G'?.001:m[2].startsWith('LB')?.45359237:1
if(Number.isFinite(n))vals[k]=+(n*factor).toFixed(4)}
}
let q=s.match(/^(COLIS|PACKAGES|CARTONS|NOMBRE DE COLIS|QUANTITE|QUANTITY|QTY)\s*[:=-]?\s*(\d[\d .,]*)$/)
if(q)vals[/^Q/.test(q[1])?'quantité':'colis']=Number(q[2].replace(/\D/g,''))
// B/L : « <n> SAID TO CONTAIN » / « <n> STC » = nombre de colis déclaré par le chargeur
if(!q&&vals.colis==null){let stc=s.match(/(?:^|[^\d.,])(\d{1,3}(?:,\d{3})*|\d+)\s*(?:\p{L}+\s+)?(?:SAID TO CONTAIN|\bSTC\b)/u);if(stc)vals.colis=Number(stc[1].replace(/\D/g,''))}
{let u=s.match(PKG);if(u&&!q)vals.colis=Number(u[1].replace(/\D/g,''))} // « <n> CARTONS <poids> KGS » : le nombre AVANT l'unité
// n° de lettre de transport aérien au format IATA : 999-5512 7734 ou 999-55127734
if(!vals.transport){let a=s.match(/\b(\d{3}-\d{4} ?\d{4})\b/);if(a)vals.transport=a[1]}
// ligne de facture « 500 x 180 USD = 90 000 »
let li=s.match(/(\d[\d ,.]*?)\s*[X×*]\s*(\d[\d ,.]*?)\s*(?:USD|EUR|DZD|CNY|\$|€)?\s*=\s*(\d[\d ,.]*\d)/)
if(li)vals._ligne={q:number(li[1]),p:number(li[2]),a:number(li[3]),text:t.trim().slice(0,120)}
// montant ou colis en toutes lettres
if(/\b(SAY|ARRETEE?|EN LETTRES|ONLY|SEULEMENT|LA SOMME DE)\b/.test(s)){
let n=inWords(s.replace(/\(.*?\)/g,' '))
if(n){if(/DOLLARS?|\bUSD\b|EUROS?|\bEUR\b|DINARS?|\bDZD\b|YUAN|RMB/.test(s))vals._mots_montant=n;else if(/CARTONS?|CTNS|PACKAGES|COLIS|PKGS|PALLETS?/.test(s))vals._mots_colis=n}}
return vals}
const L=require('./layout')
// OCR : découpe une ligne en cellules quand l’écart entre deux mots dépasse la hauteur de ligne
function cellsOf(l,w,h){
let out=[],lh=l.bbox.y1-l.bbox.y0
for(let wd of l.words||[]){if(wd.confidence<45||(/[\u0600-\u06FF]/.test(wd.text)&&wd.confidence<75&&wd.text.length<=4))continue
let last=out.at(-1),x0=wd.bbox.x0/w
if(last&&wd.bbox.x0-last.px<lh*1.1){last.t+=' '+wd.text;last.x1=wd.bbox.x1/w;last.px=wd.bbox.x1;last.words.push({t:wd.text,x0,x1:wd.bbox.x1/w})}
else out.push({t:wd.text,x0,x1:wd.bbox.x1/w,y0:l.bbox.y0/h,y1:l.bbox.y1/h,px:wd.bbox.x1,words:[{t:wd.text,x0,x1:wd.bbox.x1/w}]})}
out.forEach(c=>{c.t=c.t.replace(/(\d[.,])\s+(?=\d)/g,'$1')})
return out.length?out:[{t:l.text,x0:l.bbox.x0/w,x1:l.bbox.x1/w,y0:l.bbox.y0/h,y1:l.bbox.y1/h}]}
// Préparation d'un scan avant OCR : agrandit vers ~300 dpi, aplanit l'éclairage (ombres, papier teinté),
// binarise (fond tramé) et efface les longues lignes de tableau, que l'OCR confond avec des lettres.
async function prepare(png){
const m=await sharp(png).metadata(),width=m.width<2200?2400:Math.min(m.width,3000)
const {data,info}=await sharp(png).greyscale().resize({width}).raw().toBuffer({resolveWithObject:true})
const w=info.width,h=info.height,bg=await sharp(data,{raw:{width:w,height:h,channels:1}}).blur(30).raw().toBuffer(),out=Buffer.alloc(w*h)
// les traits de tableau sont cherchés avec un seuil plus clair que le texte : un cadre rouge ou rose (LTA, CMR)
// échappe sinon à l'effacement et l'OCR lit son bord comme un « 1 » collé au chiffre
const ink=new Uint8Array(w*h)
for(let i=0;i<out.length;i++){const v=Math.min(255,data[i]*255/Math.max(1,bg[i]));out[i]=v<185?0:255;ink[i]=v<220?1:0}
// seuils à l'échelle d'une page A4 : sur une photo courte et large, h*2,5 % effaçait les jambages des grosses lettres
const minH=Math.round(w*.035),minV=Math.round(Math.max(h*.025,w*.035)),kill=new Uint8Array(w*h)
for(let y=0;y<h;y++){let run=0;for(let x=0;x<=w;x++){if(x<w&&ink[y*w+x])run++;else{if(run>=minH)for(let k=x-run;k<x;k++)kill[y*w+k]=1;run=0}}}
for(let x=0;x<w;x++){let run=0;for(let y=0;y<=h;y++){if(y<h&&ink[y*w+x])run++;else{if(run>=minV)for(let k=y-run;k<y;k++)kill[k*w+x]=1;run=0}}}
let killed=0;for(let i=0;i<kill.length;i++)if(kill[i]){out[i]=255;killed++}
// page sans tableau (photo d'une liste simple) : la binarisation abîme plus qu'elle n'aide → traitement léger
// (éclairage aplani puis grain du papier filtré ; « normalize » amplifiait ce grain et bloquait l'OCR une minute)
if(killed<w*h*.004){const flat=Buffer.alloc(w*h);for(let i=0;i<flat.length;i++)flat[i]=Math.min(255,data[i]*255/Math.max(1,bg[i]))
return sharp(flat,{raw:{width:w,height:h,channels:1}}).median(3).png().toBuffer()}
return sharp(out,{raw:{width:w,height:h,channels:1}}).png().toBuffer()}
// Libellé mal lu par l'OCR dans une ligne « Libellé : valeur » (« Potds brut : … ») → libellé canonique
const CANON={client:'CLIENT',fournisseur:'FOURNISSEUR',produit:'PRODUIT',brut:'POIDS BRUT',net:'POIDS NET',colis:'COLIS',montant:'MONTANT',conteneur:'CONTENEUR',origine:'ORIGINE',Incoterm:'INCOTERM',transport:'BL',facture:'FACTURE',tarif:'POSITION TARIFAIRE','départ':'DEPART','arrivée':'ARRIVEE',notify:'NOTIFY'}
function fixLabel(t){
const m=String(t).match(/^\s*([^:\d]{3,45}?)\s*[:\-–]\s*(.+)$/);if(!m)return t
const l=require('./layout').labelOf(m[1]);return l?.fuzzy&&CANON[l.key]?CANON[l.key]+' : '+m[2]:t}
// ISO 6346 : la clé de contrôle permet de corriger une seule confusion typique de l'OCR
const iso6346=s=>/^[A-Z]{3}[UJZ]\d{7}$/.test(s)&&[...s.slice(0,10)].reduce((a,ch,i)=>a+2**i*(isNaN(+ch)?'0123456789A_BCDEFGHIJK_LMNOPQRSTU_VWXYZ'.indexOf(ch):+ch),0)%11%10===+s[10]
const LOOK={0:'OD8',1:'7IL4',7:'1T',5:'S6',6:'5G8',8:'B03',2:'Z7',3:'8',4:'1A',9:'8',O:'0D',D:'0O',I:'1L',S:'5',B:'8',Z:'2',G:'6',U:'V'}
function repairContainer(c){const ok=new Set()
for(let i=0;i<c.length;i++)for(const r of LOOK[c[i]]||''){const t=c.slice(0,i)+r+c.slice(i+1);if(iso6346(t))ok.add(t)}
return ok.size===1?[...ok][0]:null}
let worker,queue=Promise.resolve()
function ocr(buf){
const job=queue.then(async()=>{
if(!worker){
const dir=path.resolve('private/lang');fs.mkdirSync(dir,{recursive:true})
for(let l of ['fra','eng','ara'])fs.copyFileSync('node_modules/@tesseract.js-data/'+l+'/4.0.0_best_int/'+l+'.traineddata.gz',dir+'/'+l+'.traineddata.gz')
worker=await require('tesseract.js').createWorker('fra+eng+ara',1,{langPath:dir,cacheMethod:'none'})
await worker.setParameters({user_defined_dpi:'300'})}
// garde-fou : une page ne doit jamais bloquer le serveur
let timer,run=worker.recognize(buf,{}, {text:true,blocks:true}).then(r=>r.data)
const limit=new Promise((_,no)=>{timer=setTimeout(()=>no(Error('OCR trop long')),60000)})
try{return await Promise.race([run,limit])}catch(e){if(e.message==='OCR trop long'){const w=worker;worker=null;w.terminate().catch(()=>{});return {confidence:0,blocks:[],text:''}}throw e}finally{clearTimeout(timer)}})
queue=job.catch(()=>{});return job}
async function open(buf){
let pdf=buf.subarray(0,5).toString()==='%PDF-'
if(!pdf){
const image=sharp(buf,{limitInputPixels:52000000}),format=(await image.metadata()).format
if(!['png','jpeg','webp'].includes(format))throw Error('Format non pris en charge')
return {n:1,ext:format==='jpeg'?'.jpg':'.'+format,close:()=>{},image:async(i,max=2000)=>image.rotate().resize({width:max,height:max,fit:'inside',withoutEnlargement:true}).png().toBuffer()}}
const lib=await import('pdfjs-dist/legacy/build/pdf.mjs')
const task=lib.getDocument({data:new Uint8Array(buf),standardFontDataUrl:path.resolve('node_modules/pdfjs-dist/standard_fonts')+'/',isEvalSupported:false})
const doc=await task.promise
return {n:doc.numPages,ext:'.pdf',close:()=>task.destroy(),async native(i){
let p=await doc.getPage(i),v=p.getViewport({scale:1}),items=(await p.getTextContent()).items.filter(x=>x.str?.trim()),rows=[]
for(let x of items){
let [a,b]=v.convertToViewportPoint(x.transform[4],x.transform[5]),h=Math.max(6,x.height)
let row=rows.at(-1)
let cell={t:x.str,x0:a/v.width,x1:(a+x.width)/v.width,y0:(b-h)/v.height,y1:(b+h*.26)/v.height}
if(row&&Math.abs(row.baseline-b)<h*.35){row.text+=' '+x.str;row.box[2]=Math.max(row.box[2],(a+x.width)/v.width);row.box[0]=Math.min(row.box[0],a/v.width)
let last=row.cells.at(-1);if(cell.x0-last.x1<h*.6/v.width&&cell.x0>=last.x0){last.t+=' '+x.str;last.x1=Math.max(last.x1,cell.x1)}else row.cells.push(cell)}
else rows.push({text:x.str,baseline:b,box:[a/v.width,(b-h)/v.height,(a+x.width)/v.width,(b+h*.26)/v.height],cells:[cell]})}
return rows},async image(i,max=1900){
let p=await doc.getPage(i),v=p.getViewport({scale:1}),view=p.getViewport({scale:max/Math.max(v.width,v.height)})
let canvas=createCanvas(Math.max(1,Math.ceil(view.width)),Math.max(1,Math.ceil(view.height)))
await p.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise
let b=canvas.toBuffer('image/png');p.cleanup();return b}}}
async function scan(buf,max=40){
const doc=await open(buf),pages=[]
try{
if(doc.n>max)throw Error('Limite dépassée · 40 pages par lot')
let text="";for(let page=1;page<=doc.n;page++){
let rows=doc.native?await doc.native(page):[],confidence=null,scanned=null
// Une page scannée porte souvent un peu de texte (titre, tampon, n° de page) : on lance l’OCR sous 150 caractères
let nativeText=rows.map(x=>x.text).join('').trim()
if(nativeText.length<150){
let png=scanned=await prepare(await doc.image(page,3300)),{width:w,height:h}=await sharp(png).metadata(),result=await ocr(png)
// lecture médiocre après préparation : la préparation a pu abîmer l'image (photo atypique) ; relire l'image brute, garder la meilleure
if(result.confidence<70){const raw=await sharp(await doc.image(page,3300)).greyscale().png().toBuffer(),r2=await ocr(raw)
if(r2.confidence>result.confidence+5){result=r2;png=scanned=raw;({width:w,height:h}=await sharp(raw).metadata())}}
let lines=(result.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines)).map(l=>({text:(l.words?.length?l.words.filter(wd=>!(wd.confidence<45||(/[\u0600-\u06FF]/.test(wd.text)&&wd.confidence<75&&wd.text.length<=4))).map(wd=>wd.text).join(' '):l.text).trim().replace(/(\d[.,])\s+(?=\d)/g,'$1'),confidence:l.confidence,box:[l.bbox.x0/w,l.bbox.y0/h,l.bbox.x1/w,l.bbox.y1/h],cells:cellsOf(l,w,h)}))
if(!rows.length||lines.map(l=>l.text).join('').length>nativeText.length){rows=lines;confidence=result.confidence}}
let values={},evidence={},warnings=[],kind='',chars=0,extra={items:[],words:{}}
text+=' '+rows.map(r=>r.text).join(' ')
for(let row of rows){
chars+=row.text.length
if(!kind&&chars<650)kind=classify(row.text)
let found=parse(confidence!=null?fixLabel(row.text):row.text)
if(found._ligne)extra.items.push(found._ligne)
for(let k of ['montant','colis'])if(found['_mots_'+k]&&extra.words[k]==null)extra.words[k]=found['_mots_'+k]
for(let [key,v] of Object.entries(found)){
if(key.startsWith('_'))continue
if(key in values){if(values[key]!==v)warnings.push('Plusieurs valeurs · '+key);continue}
values[key]=v;evidence[key]={box:row.box,confidence:row.confidence,line:row.text.slice(0,160)}
if(row.confidence!=null&&row.confidence<72)warnings.push('Lecture incertaine · '+key)}}
// gros titre (« FACTURE / INVOICE ») souvent ignoré par l'OCR à pleine échelle : relire le haut de page réduit de moitié
if(!kind&&scanned&&confidence!=null){const m=await sharp(scanned).metadata(),top=await sharp(scanned).extract({left:0,top:0,width:m.width,height:Math.round(m.height*.3)}).resize(Math.round(m.width/2)).png().toBuffer()
const head=await ocr(top);for(const l of (head.text||'').split('\n')){if(kind)break;kind=classify(l)}}
// lecture par position : cases (libellé au-dessus), colonnes de tableau, ligne TOTAL
let grid=L.read(rows.flatMap(r=>r.cells||[{t:r.text,x0:r.box[0],y0:r.box[1],x1:r.box[2],y1:r.box[3]}]))
for(let row of grid.lines)for(let [key,v] of Object.entries(parse(row.text))){
if(key.startsWith('_')||key in values)continue
values[key]=v;evidence[key]={box:row.box,confidence:null,line:row.label,how:'position'}}
if(grid.items.length&&!extra.items.length)extra.items=grid.items
extra.amounts={...grid.amounts}
if(values.colis==null&&extra.words.colis){values.colis=extra.words.colis;evidence.colis={line:'Quantité écrite en toutes lettres',how:'lettres'}}
// garde-fous : une valeur absurde est écartée et signalée au lieu d’être crue
for(let [k,label] of [['brut','poids brut'],['net','poids net']])if(values[k]!=null&&!(values[k]>=1)){warnings.push('Lecture douteuse · '+label+' '+values[k]+' kg écarté');delete values[k];delete evidence[k]}
if(values.colis!=null&&!(values.colis>0&&values.colis<1e6)){warnings.push('Lecture douteuse · colis '+values.colis+' écarté');delete values.colis;delete evidence.colis}
if(values.montant!=null&&!(values.montant>0)){delete values.montant;delete evidence.montant}
for(let k of ['client','fournisseur','notify','produit','transport','facture','départ','arrivée','origine'])if(values[k]!=null&&(L.formish(values[k])||k==='transport'&&!/\d/.test(values[k])||k==='produit'&&(String(values[k]).match(/\p{L}/gu)||[]).length<3)){delete values[k];delete evidence[k]}
if(values.conteneur&&!iso6346(values.conteneur)){const fix=repairContainer(values.conteneur)
if(fix){warnings.push('Conteneur lu '+values.conteneur+', corrigé en '+fix+' par la clé ISO 6346');values.conteneur=fix}}
if(!chars||confidence!=null&&confidence<55)warnings.push('Page blanche ou peu lisible')
pages.push({page,kind,values,evidence,confidence,chars,extra,warnings:[...new Set(warnings)]})}
// un document lisible où rien ne ressemble à une pièce de transit est signalé, pas interprété
const KEYS=['client','fournisseur','colis','brut','net','montant','conteneur','transport','facture','Incoterm','NIF']
const VOCAB=/\b(?:CONSIGNEE|SHIPPER|NOTIFY|EXPEDITEUR|DESTINATAIRE|INCOTERMS?|FOB|CIF|CFR|CPT|CIP|EXW|FCA|DAP|DDP|KGS?|CARTONS?|CTNS|COLIS|PACKAGES?|PALLETS?|PALETTES|CONTAINER|CONTENEUR|PORT OF|INVOICE|FACTURE|PROFORMA|GROSS|POIDS BRUT|AWB|AIRPORT|AEROPORT|BILL OF LADING|CONNAISSEMENT|HS CODE|PACKING|COLISAGE|CMR|ORIGIN|ORIGINE|PHYTOSANITAIRES?|PHYTOSANITARY|SANITAIRES?|SANITARY|CONFORMITE|CONFORMITY|CERTIFICATE|CERTIFICAT|AUTORISATION|IMPORTATEUR|EXPORTATEUR|IMPORTER|EXPORTER|MARCHANDISES?|GOODS)\b/g
if(pages.length&&pages.every(p=>!p.kind)&&pages.reduce((a,p)=>a+p.chars,0)>300&&pages.flatMap(p=>KEYS.filter(k=>p.values[k]!=null)).length<2&&(norm(text).match(VOCAB)||[]).length<3)
pages[0].warnings.push(pages.some(p=>p.confidence!=null&&p.confidence<70)?'Scan peu lisible · aucune donnée de transit lue · rescanner ou vérifier la pièce':'Document non reconnu · aucune donnée de transit trouvée (facture, colisage, transport) · vérifier la pièce')
return {pages,ext:doc.ext,hash:hash(buf)}
}finally{await doc.close()}}
function combine(pages){
let values={},evidence={},warnings=[],chars=0,extra={items:[],words:{}}
pages.forEach((p,i)=>{
chars+=p.chars;warnings.push(...p.warnings)
extra.items.push(...(p.extra?.items||[]));for(let [k,v] of Object.entries(p.extra?.words||{}))extra.words[k]??=v
for(let [k,v] of Object.entries(p.extra?.amounts||{}))(extra.amounts??={})[k]??=v
for(let [k,v] of Object.entries(p.values)){
if(k in values){if(v!==values[k])warnings.push('Valeurs multiples · '+k);continue}
values[k]=v;evidence[k]={...p.evidence[k],page:i+1}}})
return {values,evidence,extra,warnings:[...new Set(warnings)],chars,vin:values.VIN||null,kind:pages.find(p=>p.kind)?.kind||'',pages:pages.length}}
async function photo(buf,n){const doc=await open(buf)
try{return await sharp(await doc.image(n)).resize({width:1150,height:1550,fit:'inside',withoutEnlargement:true}).jpeg({quality:88}).toBuffer()}finally{await doc.close()}}
module.exports={scan,combine,photo,hash,norm,map,nameKey,classify,parse,prepare}
