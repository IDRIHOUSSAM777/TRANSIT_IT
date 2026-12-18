const currentFile=()=>data.cases.find(c=>c.id===id)
const kindLabels={invoice:'Facture commerciale',packing:'Liste de colisage',bill:'Connaissement (B/L)',bank:'Justificatif de domiciliation bancaire',origin:'Certificat d’origine',insurance:'Attestation d’assurance',proforma:'Facture pro forma',air:'Lettre de transport aérien (LTA / AWB)',road:'Lettre de voiture (CMR si applicable)',registration:'Carte grise étrangère ou équivalent',expert:'Rapport d’expertise de conformité',identity:'Pièce d’identité ou carte de résident',residence:'Certificat de résidence',condition:'Justificatif de bon fonctionnement de moins de 3 mois',customs:'Déclaration d’exportation'}
const names={tarif:'Position tarifaire',client:'Client',fournisseur:'Fournisseur',produit:'Marchandise',départ:'Port de départ',arrivée:'Port d’arrivée',brut:'Poids brut (kg)',net:'Poids net (kg)',origine:'Origine',colis:'Colis',conteneur:'Conteneur',montant:'Montant',devise:'Devise',transport:'Titre de transport',quantité:'Quantité',facture:'N° facture'}
const aiBtn=()=>btn('Analyse intelligente','scan-text','analysisStart()','green')
let draft,flat,aiCase
const imageSrc=(key,i,n)=>'/analysis/page/'+key+'/'+i+'/'+n
function studio(html){popup(`<div id=ai>${html}</div>`);$('modal').scrollTop=0}
function analysisStart(){
aiCase=id;draft=null
studio(`<small class=note>ANALYSE INTELLIGENTE</small><h1>${id?esc(currentFile().client):'Créer depuis des documents'}</h1><p>Déposez vos pièces en vrac ou un scan regroupant plusieurs documents. Vérifiez ensuite la répartition et les valeurs proposées.</p>
<label id=drop>${icon('files')}<b>Déposer les fichiers ici ou parcourir</b><small>PDF, JPEG, PNG · 12 fichiers et 40 pages maximum · 12 Mo par fichier, 36 Mo au total</small><input type=file multiple id=lot accept=".pdf,.jpg,.jpeg,.png,.webp"></label>
${id&&count(currentFile())?btn('Relire les pièces du dossier','refresh-cw','readLot([],true)'):''}
<p class=foot>Lecture locale · aucun service d’IA externe. Conservez les originaux signés avant tout découpage.</p>`)
$('lot').onchange=e=>readLot([...e.target.files])
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('hoverDrop')}
$('drop').ondragleave=()=>$('drop').classList.remove('hoverDrop')
$('drop').ondrop=e=>{e.preventDefault();readLot([...e.dataTransfer.files])}}
async function readLot(files,existing=false){
if(!existing&&!files.length)return
const body=new FormData()
if(existing)body.append('existing',aiCase)
for(let x of files)body.append('files',x)
studio('<h2>Lecture et classement en cours</h2><progress id=readProgress></progress><p>Chaque page scannée passe par la reconnaissance de texte. Les dossiers restent inchangés jusqu’à confirmation.</p>')
const pending=$('readProgress')
pending.insertAdjacentHTML('afterend','<p class=note id=phase>Transmission des pièces au bureau…</p>')
try{
const result=await new Promise((resolve,reject)=>{
let xhr=new XMLHttpRequest()
xhr.open('POST','/analysis/start')
xhr.setRequestHeader('x-transit','1')
xhr.upload.onprogress=e=>{if(e.lengthComputable){pending.max=e.total;pending.value=e.loaded}}
xhr.upload.onload=()=>{pending.removeAttribute('value');if(pending.isConnected)$('phase').textContent='Lecture des pages et identification des pièces…'}
xhr.onerror=()=>reject(Error('Connexion au bureau interrompue.'))
xhr.onload=()=>{if(xhr.status!==200)return reject(Error(xhr.responseText));try{resolve(JSON.parse(xhr.responseText))}catch{reject(Error('Réponse illisible.'))}}
xhr.send(body)})
if(!pending.isConnected||!$('modal').open)return
draft=result;flat=draft.files.flatMap((x,f)=>x.pages.map((p,i)=>({...p,f,i})))
reviewLot()
}catch(e){if(pending.isConnected&&$('modal').open)studio(`<p class=warn>${esc(e.message)}</p>${btn('Recommencer','refresh-cw','analysisStart()')}`)}}
function suggest(p,type){
let file=draft.files[p.f]
if(file.source)return file.source
if(p.kind==='invoice'&&type==='Import véhicule')return 'Facture d’achat ou contrat de vente'
if(p.kind==='origin'&&type==='Export')return 'Certificat d’origine CACI'
return kindLabels[p.kind]||''}
function reviewLot(){
let c=aiCase?currentFile():null,type=c?.type||(flat.some(p=>p.kind==='registration')?'Import véhicule':'Import marchandises')
const row=(p,j)=>{
let file=draft.files[p.f],same=p.i&&(!p.kind||file.source||p.kind===flat[j-1].kind)
let duplicate=draft.files.slice(0,p.f).some(x=>x.hash===file.hash)
let optionsList=[...(p.i?[['join','Suite de la page précédente']]:[]),['start','Nouvelle pièce'],['skip','Exclure cette page']]
let choice=duplicate?'skip':same?'join':'start'
return `<article class=pageCard>
<a href="${imageSrc(draft.key,p.f,p.page)}" target=_blank rel=noopener title="Agrandir la page"><img loading=lazy src="${imageSrc(draft.key,p.f,p.page)}" alt="Page ${p.page}"></a>
<div><small>${esc(file.title)} · p. ${p.page} / ${file.pages.length} · ${p.confidence===null?'PDF texte':'OCR '+Math.round(p.confidence)+' %'}</small>
<b>${esc(kindLabels[p.kind]||'Type à préciser')}</b>
${duplicate?'<small class=red>Fichier déjà présent dans le lot</small>':''}
<small class=red>${esc(p.warnings.join(' · '))}</small>
<select aria-label="Classement page ${j+1}" id="choice${j}" onchange="changeGroup(${j})">${optionsList.map(([v,n])=>`<option value="${v}" ${v===choice?'selected':''}>${n}</option>`).join('')}</select>
<input aria-label="Nom de pièce ${j+1}" placeholder="Nom de la pièce" maxlength=90 list=docNames id="label${j}" value="${esc(suggest(p,type))}" oninput="summarize()" ${choice==='start'?'':'hidden'}>
<small>${esc(Object.entries(p.values).map(([k,v])=>(names[k]||k)+' '+v).join(' · '))}</small>
</div></article>`}
studio(`<small class=note>ANALYSE INTELLIGENTE · ${flat.length} PAGE(S)</small><h1>Vérifier avant classement</h1>
<p>Ouvrez une vignette pour agrandir la page. Une suite reste dans le même PDF. Les champs contradictoires sont à confirmer.</p>
<div class=aiReview><div><datalist id=docNames>${[...new Set([...(c?.docs.map(x=>x.name)||[]),...Object.values(kindLabels)])].map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>${flat.map(row).join('')}</div>
<section><h2>${c?esc(c.client)+' · '+c.id:'Nouveau dossier'}</h2>
${c?'':`<label>Opération<select id=aType onchange="typeLot()">${options(data.types)}</select></label><label>Transport<select id=aMode></select></label>`}
<div id=proposal></div></section></div>
<div class=aiFoot><div id=lotMessage></div><button class=green id=confirmLot onclick="commitLot()">Confirmer le classement</button></div>`)
if(!c){$('aType').value=type;typeLot()}else summarize()}
function typeLot(){let t=$('aType').value
$('aMode').innerHTML=options(data.models[t].modes)
if(flat.some(p=>p.kind==='air'))$('aMode').value='Aérien'
if(flat.some(p=>p.kind==='road'))$('aMode').value='Routier'
flat.forEach((p,j)=>{$('label'+j).value=suggest(p,t)})
summarize()}
function changeGroup(j){$('label'+j).hidden=$('choice'+j).value!=='start';summarize()}
function groups(){
let list=[],group
for(let [j,p] of flat.entries()){
let choice=$('choice'+j).value
if(choice==='skip')continue
if(choice==='start'){group={name:$('label'+j).value.trim(),f:p.f,pages:[]};list.push(group)}
if(!group||group.f!==p.f)throw Error('Choisissez « Nouvelle pièce » pour la première page retenue.')
group.pages.push(p.i)}
return list}
function candidates(list){
let records={}
for(let g of list)for(let i of g.pages)for(let [k,v] of Object.entries(draft.files[g.f].pages[i].values)){
let key=draft.map[k];if(!key)continue
records[k]??=new Set();records[k].add(String(v))}
return records}
function summarize(){
let list
try{list=groups()}catch(e){$('lotMessage').textContent=e.message;$('confirmLot').disabled=true;return}
let c=aiCase?currentFile():null,records=candidates(list),alerts=[],possible=new Set(),form=''
const retained=Object.fromEntries([...$('proposal').querySelectorAll('[data-user]')].map(x=>[x.id,x.value]))
function propose(k,n,v,placeholder=''){
form+=`<label>${esc(n)}<input id="ai-${k}" value="${esc(retained['ai-'+k]??v)}" ${Object.hasOwn(retained,'ai-'+k)?'data-user=1':''} oninput="this.dataset.user=1" maxlength=120 placeholder="${esc(placeholder)}"></label>`}
if(!c){propose('client','Client',records.client?.size===1?[...records.client][0]:'');propose('port','Port ou point de passage',records.arrivée?.size===1?[...records.arrivée][0]:'')}
for(let [k,set] of Object.entries(records)){
let key=draft.map[k],arr=[...set],prev=c?.info[key]
if(set.size>1)alerts.push((names[k]||k)+' · '+arr.join(' / '))
if(['client','NIF','conteneur','VIN'].includes(k)){
for(let val of arr){
if(c&&(k==='client'?c.client:prev)&&String(k==='client'?c.client:prev).toUpperCase()!==val.toUpperCase())alerts.push('Dossier à vérifier · '+k+' '+val)
for(let other of data.cases.filter(x=>x.id!==aiCase)){
if(String(k==='client'?other.client:other.info[key]||'').toUpperCase()===val.toUpperCase()||other.docs.some(d=>d.file&&d.values?.[k]===val))possible.add(other.id+' · '+other.client)
}}}
if(k==='client')continue
propose(key,names[k]||k,prev|| (set.size===1?arr[0]:''),arr.join(' / '))}
const replace=list.map(g=>c?.docs.find(x=>x.name===g.name&&x.file)?.name).filter(Boolean)
$('proposal').innerHTML=`${possible.size?`<p class=warn>Autres dossiers associés à vérifier · ${esc([...possible].join(', '))}</p>`:''}
${alerts.map(x=>`<div class=warn>${esc(x)}</div>`).join('')}
${replace.length?`<div class=warn>Pièces à remplacer · ${esc(replace.join(', '))}</div>`:''}
${replace.length||possible.size||alerts.length?'<label class=ack><input type=checkbox id=override> J’ai vérifié l’attribution et les remplacements éventuels.</label>':''}
<h3>Fiche proposée</h3><small>Les valeurs existantes ont priorité. Les cases vides ne modifient pas la fiche.</small>${form}`
$('lotMessage').textContent=list.length+' pièce(s) · '+(flat.length-list.reduce((n,g)=>n+g.pages.length,0))+' page(s) exclue(s)'
$('confirmLot').disabled=!list.length}
async function commitLot(){
try{
let c=aiCase?currentFile():null,list=groups(),info={},override=$('override')?.checked||false
if($('override')&&!override)throw Error('Confirmez la vérification dans la fiche proposée.')
if(list.some(g=>!g.name))throw Error('Nommez chaque pièce ou excluez la page.')
if(!c&&(!$('ai-client').value.trim()||!$('ai-port').value.trim()))throw Error('Complétez le client et le port.')
for(let g of list){g.replace=c?.docs.find(d=>d.name===g.name)?.file;g.office=/^(Connaissement|Lettre de|Rapport d’expertise|Déclaration)/.test(g.name)}
for(let x of $('proposal').querySelectorAll('input[id^="ai-"]'))info[x.id.slice(3)]=x.value
$('confirmLot').disabled=true
let result=await api('analysis/commit',{groups:list,key:draft.key,id:aiCase,type:$('aType')?.value,mode:$('aMode')?.value,client:info.client,port:info.port,info,override})
id=result;oldId=id;pane='Documents';draft=null;$('modal').close();await refresh();window.scrollTo(0,0);notify('Classement enregistré · contrôles recalculés')
}catch(e){$('lotMessage').textContent=e.message;$('lotMessage').className='red';$('confirmLot').disabled=false}}
function tableRows(c){
const rows=new Map()
for(const [i,d] of c.docs.entries()){
if(!d.file)continue
for(let [k,v] of Object.entries({...d.values,...(d.vin?{VIN:d.vin}:{})})){
if(!rows.has(k))rows.set(k,[])
rows.get(k).push({i,v:String(v),d,e:d.evidence?.[k]})}}
return [...rows].map(([key,items])=>({key,items,diff:!c.equivalent?.[key]&&new Set(items.map(x=>x.v.trim().toUpperCase())).size>1})).sort((a,b)=>Number(b.diff)-Number(a.diff))}
function findings(c){
if(token)return ''
let rows=tableRows(c)
return `${(c.identity||[]).map(x=>`<div class=warn><b>Attribution à vérifier · ${esc(x.name)}</b><br>${esc(x.wrong.join(', '))}${x.matches.map(m=>btn(esc(m.id+' · '+m.client),'search',"selectId('"+m.id+"')")).join('')}</div>`).join('')}
${rows.length?`<div class=insights><div class="flex spread"><h2>Contrôle des valeurs</h2><small>${rows.filter(r=>r.diff).length} écart(s) entre pièces</small></div>
<p>Choisissez une ligne pour vérifier la lecture sur les documents.</p>
${rows.map(({key,items,diff},j)=>`<button class="evidenceRow ${diff?'difference':''}" onclick="compareField(${j})"><span>${esc(names[key]||key)}</span><span>${esc([...new Set(items.map(x=>x.v))].join(' / '))}</span><small>${diff?'Écart':items.length===1?'1 source':'Accord'} ›</small></button>`).join('')}</div>`:''}`}
function compareField(j){
let c=currentFile(),{key,items,diff}=tableRows(c)[j]
studio(`<small class=note>CONTRÔLE INTERDOCUMENTS · ${c.id}</small><h1>${esc(names[key]||key)}</h1><p>${diff?'Écart détecté. Confirmez les unités et le périmètre des documents.':'Contrôlez la zone surlignée avant toute correction.'}</p>
<div class=sources>${items.map(({i,d,e,v})=>{
let [x,y,r,b]=e?.box||[]
return `<section><small>${esc(d.name)} · p. ${e?.page||1} · ${e?e.confidence==null?'PDF texte':'OCR '+Math.round(e.confidence)+' %':'Localisation indisponible'}</small>
<h2>${esc(v)}</h2><div class="paper${diff?' discrepancy':''}"><img src="${imageSrc(c.id,i,e?.page||1)}">${e?`<i style="top:${100*y}%;left:${100*x}%;width:${100*(r-x)}%;height:${100*(b-y)}%"></i>`:''}</div>
<p>${esc(e?.line||'Relancez la lecture pour localiser cette valeur.')}</p>
${closed(c)?'':`<div class=flex>${btn('Corriger la lecture','pencil','correctRead('+j+','+i+')')}${!d.office?btn('Demander correction','send','requestFix('+i+','+j+')'):''}</div>`}</section>`}).join('')}</div>`)}
async function correctRead(j,i){
let c=currentFile(),{key,items}=tableRows(c)[j],item=items.find(x=>x.i===i)
let value=prompt('Valeur vérifiée sur la pièce · '+(names[key]||key),item.v)
if(!value||value===item.v)return
try{await api('analysis/correct',{id,index:i,key,value,file:item.d.file});$('modal').close();await refresh();notify('Lecture corrigée et journalisée')}catch(e){alert(e.message)}}
function requestFix(i,j){
let c=currentFile(),d=c.docs[i],row=tableRows(c)[j]
let checkIdentity=c.identity?.some(x=>x.name===d.name)
const issue=checkIdentity?'Merci de vérifier que la pièce « '+d.name+' » correspond bien à ce dossier et de déposer la bonne version.':row?'Merci de vérifier le champ « '+(names[row.key]||row.key)+' » sur '+d.name+' (valeur lue : '+row.items.find(x=>x.i===i).v+'). '+(row.diff?'Les autres pièces indiquent '+[...new Set(row.items.filter(x=>x.i!==i).map(x=>x.v))].join(' / ')+'. ':'')+'Merci de déposer la version corrigée.':'Merci de déposer une nouvelle version de '+d.name+'.'
studio(`<h2>Demander une correction</h2><p>${esc(c.client)} · ${esc(d.name)}</p><textarea id=reason rows=5 maxlength=400 style="width:100%;font:inherit">${esc(issue)}</textarea><p>La pièce sera retirée de la liste active et son emplacement rouvert. Le message et le lien restent à partager par vos soins.</p>${btn('Préparer le lien','link','prepareFix('+i+')','green')}`)}
async function prepareFix(i){
let note=$('reason').value.trim()
if(!note)return
await api(route('request'),{index:i,note});$('modal').close();await refresh();await share('drop')}
function checkScan(canvas){
let w=canvas.width,h=canvas.height,a=canvas.getContext('2d').getImageData(0,0,w,h).data
let lum=new Uint8Array(w*h),sum=0,sq=0,detail=0,edge=0,highlight=0,inkX=0,inkY=0
for(let i=0;i<lum.length;i++){let v=lum[i]=(a[i*4]+2*a[i*4+1]+a[i*4+2])/4;sum+=v;sq+=v*v;if(v>251)highlight++}
let n=lum.length,mean=sum/n,contrast=Math.sqrt(Math.max(0,sq/n-mean**2))
for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
let i=y*w+x,v=lum[i],dx=v-lum[i-1],dy=v-lum[i-w]
inkX+=Math.abs(dx);inkY+=Math.abs(dy)
detail+=(4*v-lum[i-1]-lum[i+1]-lum[i-w]-lum[i+w])**2
if((x<4||y<4||x>w-5||y>h-5)&&Math.abs(dx)+Math.abs(dy)>65)edge++}
let warnings=[]
if(mean<80)warnings.push('image sombre')
if(contrast<9)warnings.push('page blanche ou contraste faible')
else if(detail/n<48)warnings.push('flou possible')
if(edge>Math.max(12,(w+h)*.018))warnings.push('contenu près des bords')
if(mean<200&&highlight/n>.09)warnings.push('zones surexposées ou reflets possibles')
if(w>h&&inkY>inkX*1.45)warnings.push('orientation à vérifier')
return warnings}

const recentScans=new Map()
async function fingerprint(file){
let h=2166136261
for(let v of new Uint8Array(await file.arrayBuffer()))h=Math.imul(h^v,16777619)
return file.size+'-'+h}
