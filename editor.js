const sizeText=n=>n>1000000?(n/1000000).toFixed(2)+' Mo':(n/1000).toFixed(1)+' Ko'
async function editDocument(file,index,existing){
const pdf=/\.pdf$/i.test(file.name)||file.type==='application/pdf',heading=data.cases.find(x=>x.id===id).docs[index].name
popup(`<section id=studio><h2>${esc(heading)}</h2><p>${pdf?'PDF':'Photo'} · ${sizeText(file.size)} · ${existing?'La pièce reçue reste intacte.':'Traitement sur cet appareil avant envoi.'}</p>
<div class=layout><div><div id=paper><canvas id=preview></canvas></div>
<div class="flex spread" style="margin:8px 0"><button id=prev>←</button><small id=pageNo>Chargement…</small><button id=next>→</button></div>
<div class=flex><button id=rotate>Tourner</button><button id=autoCrop>Recadrer auto</button><button id=reset>Réinitialiser</button></div></div>
<div><label for=target>Taille maximale du fichier</label>
<div style="display:grid;grid-template-columns:1fr 90px;gap:8px;align-items:center">
<input style="margin:0" type=number id=target inputmode=decimal min=0.001 step=any placeholder="Facultatif">
<select id=unit aria-label="Unité de taille"><option value=1000>Ko</option><option value=1000000>Mo</option></select></div>
<div class=flex style="gap:5px;margin-bottom:9px"><button id=k200>200 Ko</button><button id=k500>500 Ko</button><button id=m1>1 Mo</button><button id=clearSize>Effacer</button></div>
<small id=targetHint></small>
<label id=manualQuality>Compression<select id=quality><option value="0">Fine · impression</option><option value="1" selected>Équilibrée · lecture</option><option value="2">Forte · fichier léger</option></select></label>
<div class=fieldgrid>${['Haut','Bas','Gauche','Droite'].map((x,i)=>`<label>${x} <b id="pct${i}"></b><input type=range id="side${i}" min=0 max=42 step=1 value=0></label>`).join('')}</div>
<label>Marge blanche <b id=padText></b><input type=range id=pad min=0 max=12 value=0></label>
<button id=all>Appliquer à toutes les pages</button>
<small>${pdf?'La copie compressée convertit les pages en images. Conservez les PDF signés ou avec texte sélectionnable en version originale.':'Vérifiez que les quatre bords du document sont visibles.'}</small></div></div>
<div class=red id=qualityAlert></div><p role=status id=feedback style="margin:12px 0 0">Ouverture…</p>
<div class=buttons><button id=original>${existing?'Télécharger l’original':'Envoyer l’original'}</button><button id=build class=green>Compresser</button><button id=proof style="display:none">Vérifier la copie</button><button id=use class=green style="display:none">${existing?'Télécharger la copie':'Envoyer la copie'}</button></div></section>`)
const root=$('studio'),dialog=$('modal'),alive=()=>root.isConnected&&dialog.open,feedback=$('feedback'),out=$('preview')
let doc,image,pages=[],pos=0,canvas,copy,processing=false,stopped=false
const defaults=()=>({cuts:[0,0,0,0],pad:0,rotate:0})
const controls=()=>root.querySelectorAll('button,select,input')
function lock(b){processing=b;controls().forEach(x=>x.disabled=b);if(!b){$('prev').disabled=!pos;$('next').disabled=pos>=pages.length-1}}
let proofUrl
function clearProof(){if(proofUrl)URL.revokeObjectURL(proofUrl);proofUrl=null}
function invalidate(){clearProof();$('proof').style.display='none';copy=null;$('use').style.display='none';$('build').style.display='';feedback.textContent='Aperçu · réglez les marges, puis cliquez sur Compresser.'}
function issue(e){if(!alive())return;feedback.textContent=e.message||'Impossible de traiter ce fichier.';lock(false)}
function cancel(e){if(processing&&busy)e.preventDefault()}
dialog.addEventListener('cancel',cancel)
dialog.addEventListener('close',()=>{stopped=true;clearProof();dialog.removeEventListener('cancel',cancel);doc?.destroy();if(image)URL.revokeObjectURL(image.src)},{once:true})
async function finish(f){
if(existing){let link=document.createElement('a');link.download=f.name;link.href=URL.createObjectURL(f);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),20000);return}
let signature=await fingerprint(f)
if(recentScans.get(id)?.has(signature)&&!confirm('Ce fichier a déjà été envoyé dans ce dossier depuis cet onglet. Envoyer quand même ?'))return
lock(true);feedback.textContent='Envoi et lecture du document…';let closeBtn=dialog.querySelector('button');closeBtn.disabled=true
try{await uploadDocument(f,index);if(!recentScans.has(id))recentScans.set(id,new Set());recentScans.get(id).add(signature);dialog.close()}catch(e){issue(e)}finally{closeBtn.disabled=false}}
$('original').onclick=()=>finish(file)
$('use').onclick=()=>copy&&finish(copy)
lock(true)
async function source(n,max){
const c=document.createElement('canvas'),g=c.getContext('2d')
if(pdf){
const p=await doc.getPage(n+1),v=p.getViewport({scale:1}),view=p.getViewport({scale:max/Math.max(v.width,v.height)})
c.width=Math.ceil(view.width);c.height=Math.ceil(view.height);c.scale=view.scale
await p.render({canvasContext:g,viewport:view}).promise;p.cleanup()
}else{
let r=Math.min(1,max/Math.max(image.naturalWidth,image.naturalHeight))
c.width=Math.round(image.naturalWidth*r);c.height=Math.round(image.naturalHeight*r);g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(image,0,0,c.width,c.height)}
return c}
function transform(c,s,dest){
let [t,b,l,r]=s.cuts.map(x=>x/100),w=c.width*(1-l-r),h=c.height*(1-t-b),p=Math.min(w,h)*s.pad/100
dest.width=Math.max(1,Math.round((s.rotate%2?h:w)+2*p));dest.height=Math.max(1,Math.round((s.rotate%2?w:h)+2*p))
let g=dest.getContext('2d');g.fillStyle='white';g.fillRect(0,0,dest.width,dest.height);g.translate(dest.width/2,dest.height/2);g.rotate(s.rotate*Math.PI/2);g.drawImage(c,l*c.width,t*c.height,w,h,-w/2,-h/2,w,h)}
function render(){
let s=pages[pos];transform(canvas,s,out)
const issues=checkScan(out)
$('qualityAlert').textContent=issues.length?'À vérifier sur cette page · '+issues.join(' · '):'' 
s.cuts.forEach((v,i)=>{$('side'+i).value=v;$('pct'+i).textContent=v+' %'})
$('pad').value=s.pad;$('padText').textContent=s.pad+' %';$('pageNo').textContent='Page '+(pos+1)+' / '+pages.length}
async function show(n){lock(true);canvas=await source(n,1040);if(stopped)return;pos=n;render();lock(false)}
function mutate(fn){invalidate();fn(pages[pos]);render()}
$('rotate').onclick=()=>mutate(s=>s.rotate=(s.rotate+1)%4)
$('autoCrop').onclick=()=>mutate(s=>{
const w=canvas.width,h=canvas.height,a=canvas.getContext('2d').getImageData(0,0,w,h).data
let left=w,right=0,top=h,bottom=0,light=0
for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){
let k=(y*w+x)*4
if(Math.min(a[k],a[k+1],a[k+2])>175)light++}
let white=light*9>w*h*.72
for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){
let k=(y*w+x)*4,v=(a[k]+a[k+1]+a[k+2])/3
if(white?v<150:v>185){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}}
if(right<=left||bottom<=top){feedback.textContent='Bords incertains. Ajustez les marges manuellement.';return}
s.cuts=[top/h,1-bottom/h,left/w,1-right/w].map(x=>Math.max(0,Math.min(42,Math.floor(x*100)-3)))})
$('reset').onclick=()=>mutate(s=>Object.assign(s,defaults()))
$('all').onclick=()=>mutate(s=>{pages=pages.map(()=>({...s,cuts:s.cuts.slice()}));feedback.textContent='Même cadrage et rotation appliqués partout. Vérifiez les autres pages.'})
$('pad').oninput=e=>mutate(s=>s.pad=+e.target.value)
for(let i=0;i<4;i++)$('side'+i).oninput=e=>mutate(s=>s.cuts[i]=+e.target.value)
$('quality').onchange=invalidate
function limit(){return Math.round($('target').valueAsNumber*Number($('unit').value))}
function updateLimit(){
invalidate()
let chosen=$('target').value!==''||$('target').validity.badInput
$('manualQuality').style.display=chosen?'none':'block'
$('targetHint').textContent=chosen?'Qualité automatique · limite pour toutes les pages réunies. 1 Ko = 1 000 octets.':''
$('build').textContent=chosen?'Optimiser à la taille cible':'Compresser'
if(chosen&&file.size<=limit())feedback.textContent='L’original respecte déjà cette limite. Conservez-le si le cadrage convient.'}
$('target').oninput=updateLimit
$('unit').onchange=updateLimit
for(let [k,v,u] of [['k200',200,1000],['k500',500,1000],['m1',1,1000000],['clearSize','',1000]]){
$(k).onclick=()=>{$('target').value=v;$('unit').value=u;updateLimit()}}
$('proof').onclick=()=>{if(!copy)return;if(!proofUrl)proofUrl=URL.createObjectURL(copy);window.open(proofUrl,'_blank','noopener')}

$('prev').onclick=()=>show(pos-1).catch(issue)
$('next').onclick=()=>show(pos+1).catch(issue)
async function encode(max,q,prefix){
let write=pdf?await PDFLib.PDFDocument.create():null,blob
for(let j=0;j<pages.length;j++){
if(stopped)return
feedback.textContent=prefix+' · '+(j+1)+' / '+pages.length
let src=await source(j,max),dst=document.createElement('canvas')
transform(src,pages[j],dst)
blob=await new Promise(resolve=>dst.toBlob(resolve,'image/jpeg',q))
if(!blob)throw Error('Conversion impossible.')
if(pdf){let jpeg=await write.embedJpg(await blob.arrayBuffer()),w=dst.width/src.scale,h=dst.height/src.scale;write.addPage([w,h]).drawImage(jpeg,{x:0,y:0,width:w,height:h})}
src.width=dst.width=1}
if(stopped)return
return new File([pdf?await write.save():blob],file.name.replace(/\.[^.]+$/,'')+'-optimise'+(pdf?'.pdf':'.jpg'),{type:pdf?'application/pdf':'image/jpeg'})
}
$('build').onclick=async()=>{
const targeted=$('target').value!==''||$('target').validity.badInput,cap=targeted?limit():Infinity
if(targeted&&(!Number.isSafeInteger(cap)||cap<1)){feedback.textContent='Entrez une limite supérieure à zéro.';return}
const unchanged=pages.every(p=>!p.pad&&!p.rotate&&p.cuts.every(x=>!x))
if(targeted&&file.size<=cap&&unchanged){
feedback.textContent='Original déjà conforme · '+file.size.toLocaleString('fr-FR')+' octets. Utilisez le bouton original pour préserver la qualité.';return}
invalidate();lock(true)
try{
if(!targeted){
const [max,q]=[[2400,.9],[1750,.76],[1200,.56]][+$('quality').value]
copy=await encode(max,q,'Compression')
}else{
let lower=-1,upper=101,minSize=Infinity
// Verifier les deux bornes puis affiner la meilleure combinaison mesurée.
for(let pass=0;pass<8&&upper-lower>1;pass++){
let score=pass===0?100:pass===1?0:Math.floor((lower+upper)/2)
let max=900+score*15,quality=0.38+score*0.0055
const result=await encode(max,quality,'Essai '+(pass+1))
if(stopped)return
minSize=Math.min(minSize,result.size)
if(result.size<=cap){lower=score;copy=result;if(score===100||result.size>=cap*.985)break}
else{upper=score;if(!score)break}
await new Promise(r=>setTimeout(r,0))}
if(!copy){
feedback.textContent='Limite non atteinte. Plus petite copie testée : '+sizeText(minSize)+'. Augmentez la limite ou réduisez les marges. Aucun fichier envoyé.'
lock(false);return}}
if(stopped)return
let gain=Math.round((1-copy.size/file.size)*100)
feedback.textContent=sizeText(file.size)+' → '+sizeText(copy.size)+(gain>0?' · '+gain+' % de réduction':' · Aucun gain de taille. Préférez l’original si le cadrage convient.')
if(targeted)feedback.textContent+=' · Limite respectée · '+copy.size.toLocaleString('fr-FR')+' octets sur '+cap.toLocaleString('fr-FR')+'. Vérifiez la lisibilité.'
$('proof').style.display=''
$('use').style.display='';$('build').style.display='none';lock(false)
}catch(e){issue(e)}}
try{
if(pdf){
let lib=await import('/pdf.mjs');lib.GlobalWorkerOptions.workerSrc='/pdf.worker.mjs'
doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,standardFontDataUrl:location.origin+'/fonts/'}).promise
if(doc.numPages>40)throw Error('Limite de 40 pages pour la compression locale.')
}else{image=new Image();image.src=URL.createObjectURL(file);await image.decode()}
if(stopped)return
pages=Array.from({length:pdf?doc.numPages:1},defaults);$('all').style.display=pages.length>1?'':'none'
await show(0);if(!stopped)invalidate()
}catch(e){if(!alive())return;feedback.textContent='Aperçu indisponible. '+e.message;$('original').disabled=false}
}
