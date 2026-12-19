let view='Accueil',pane='Aperçu',oldId='',libraryQuery='',filterOpen=false
const navItems=[['Accueil','layout-dashboard','Vue d’ensemble'],['Dossiers','folders'],['Clients','users'],['Documents','files'],['Tâches','list-checks','Tâches et alertes'],['Archives','archive']]
const mark=`<img class=mark src="/brand/transit-mark.png" alt="" width=40 height=40>`
const brand=`<div class=brand aria-label="Transit">${mark}<span class=wm>Trans<span class=it><span class=i>I</span>T</span></span></div>`
const initials=s=>esc(s.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())
const avatar=c=>`<span class="avatar">${initials(c.client)}</span>`
const activeCases=()=>data.cases.filter(scopes.Actifs)
const needed=c=>c.docs.filter(d=>!d.file&&!d.office)
const jobs=()=>activeCases().flatMap(c=>[...flags(c).map(t=>({c,t,r:0})),...(needed(c).length?[{c,t:`Relancer pour ${needed(c).length} pièce${needed(c).length>1?'s':''}`,r:1}]:[]),...(c.docs.some(d=>d.office&&!d.file)?[{c,t:'Compléter les pièces du bureau',r:2}]:[]),...(c.status==='À contrôler'?[{c,t:'Valider les documents',r:2}]:[])]).sort((a,b)=>rankTask(a)-rankTask(b))
function nav(v,s='Actifs'){id='';view=v;scope=v==='Archives'?'Archives':s;search=libraryQuery='';picks={};filterOpen=false;pane='Aperçu';document.body.classList.remove('menuOpen');draw();window.scrollTo(0,0)}
function selectId(x,next='Aperçu'){id=x;pane=next;oldId=x;document.body.classList.remove('menuOpen');draw();window.scrollTo(0,0)}
function labelOf(v){let e=navItems.find(x=>x[0]===v);return e?.[2]||v}
function shell(){
document.body.className='desk'
let n=jobs().length
$('chrome').innerHTML=`<nav id=side>${brand}<small>ESPACE DE TRAVAIL</small>${navItems.map(([v,i])=>`<button class="${(id?'Dossiers':view)===v?'chosen':''}" onclick="nav('${v}')">${icon(i)}${labelOf(v)}${v==='Tâches'&&n?`<em>${n}</em>`:''}</button>`).join('')}
<small>OUTILS</small>
<button onclick="newAnalysis()">${icon('scan-text')}Analyse intelligente</button>
<button onclick="scannerList()">${icon('scan-line')}Scanner mobile</button>
<div class=sidefoot><button onclick="window.open('/presentation','_blank','noopener')">${icon('presentation')}Présentation</button><button onclick="helpDesk()">${icon('circle-help')}Guide rapide</button><div class=account><span class=avatar>BA</span><div><b>Bureau d’Alger</b><small>Transitaire</small></div><button title="Déconnexion" aria-label="Déconnexion" onclick="api('logout',{}).then(()=>location.reload())">${icon('log-out')}</button></div></div></nav>
<button class=veil aria-label="Fermer le menu" onclick="document.body.classList.remove('menuOpen')"></button>
<div class=toolbar><button class=burger aria-label=Menu onclick="document.body.classList.toggle('menuOpen')">${icon('menu')}</button><button class=universal onclick="findAll()">${icon('search')}<span>Rechercher un dossier, un client, un document…</span><kbd>⌘ K</kbd></button>
<div class=toolright><span class=local><i></i>Bureau local</span><button title="Tâches et alertes" aria-label="Tâches et alertes" onclick="nav('Tâches')">${icon('bell')}${n?'<i class="'+(activeCases().some(c=>flags(c).length)?'urgent':'')+'"></i>':''}</button></div></div>`}
function helpDesk(){document.body.classList.remove('menuOpen');popup(`<h2>Guide rapide</h2><p>Ouvrez un dossier pour mettre à jour le transport et la douane. Chaque modification est enregistrée dans l’historique.</p><p>Dans Documents, sélectionnez une pièce pour importer un fichier ou scanner une photo. Dans Partage, créez un lien de dépôt pour le client.</p><p>Analyse intelligente classe un lot et compare les valeurs. Contrôlez les résultats avant validation.</p><small>Démo locale en HTTP. Utilisez des documents fictifs sur un réseau privé.</small>`)}
function newAnalysis(){document.body.classList.remove('menuOpen');if(id)nav('Accueil');analysisStart()}
function scannerList(){document.body.classList.remove('menuOpen');popup(`<h2>Scanner mobile</h2><p>Choisissez un dossier pour afficher son QR code.</p>${activeCases().map(c=>`<button class=entry onclick="$('modal').close();selectId('${c.id}','Documents');share('scan')">${avatar(c)}<b>${esc(c.client)}</b>${c.id} ${icon('qr-code')}</button>`).join('')||'Aucun dossier actif.'}`)}
const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function matches(c,q){return fold([c.client,c.port,c.id,c.type,c.mode,...Object.values(c.info),...c.docs.flatMap(d=>[d.name,...Object.values(d.values||{})])].join(' ')).includes(fold(q))}
function findAll(){popup(`<h2>Recherche globale</h2><input id=findBox type=search placeholder="Client, référence, pièce, conteneur…" oninput="findResults()"><div id=findRows></div>`);findResults();$('findBox').focus()}
function findResults(){$('findRows').innerHTML=data.cases.filter(c=>matches(c,$('findBox').value)).map(c=>`<button class=entry onclick="$('modal').close();selectId('${c.id}')">${avatar(c)}<b>${esc(c.client)}</b> ${c.id} ${icon('arrow-up-right')}</button>`).join('')||'Aucun dossier trouvé.';icons()}
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('menuOpen');if(data&&!token&&!$('modal').open&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();findAll()}})
const headline=()=>`<div class="flex spread headline"><div><h1>${labelOf(view)}</h1><small>${new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Algiers'}).replace(/^./,x=>x.toUpperCase())} · Alger</small></div><div class=flex>${btn('Analyse intelligente','scan-text','analysisStart()')}${btn('Nouveau dossier','plus','createCase()','green')}</div></div>`
function draw(){
if(token){document.body.className='portal';$('chrome').innerHTML='';return detail()}
if(!id||oldId!==id)pane='Aperçu'
oldId=id;shell()
if(id)return detail()
let home=view==='Accueil'
$('root').innerHTML=headline()+(home?overview():view==='Tâches'?tasks(false):['Clients','Documents'].includes(view)?library():registry())
if(['Accueil','Dossiers','Archives'].includes(view))rows()
else if($('libraryRows'))libraryRows()
icons()}
function overview(){
let cards=[['Actifs','Dossiers actifs','folder-open',activeCases().length],['À relancer','Clients à relancer','send',new Set(data.cases.filter(scopes['À relancer']).map(c=>fold(c.client))).size],['Alertes','Dossiers en alerte','triangle-alert',data.cases.filter(scopes.Alertes).length],['À contrôler','À contrôler','clipboard-check',activeCases().filter(c=>c.status==='À contrôler').length]]
return `<section class=metrics>${cards.map(([s,n,i,v],j)=>`<button onclick="nav('Dossiers','${s}')"><span class="tile tone${j===2&&!v?'Empty':j}">${icon(i)}</span><span>${n}<b>${v}</b></span>${icon('arrow-up-right')}</button>`).join('')}</section><div class=lower>${tasks(true)}${upcoming()}</div>${registry(true)}`}
function registry(home=false){return `<section class="box register"><div class="flex spread pad"><h2>${home?'Dossiers en cours':scope==='Actifs'?'Tous les dossiers actifs':esc(scope)}</h2>${home?btn('Tout voir','arrow-right',"nav('Dossiers')",'link'):`<div class=flex>${scope!=='Actifs'&&view!=='Archives'?btn('Tous les actifs','x',"nav('Dossiers')"):''}<button onclick="filterOpen=!filterOpen;draw()">${icon('sliders-horizontal')}Filtres</button></div>`}</div>
${home?'':`<div class="flex tools"><input type=search aria-label="Recherche dans les dossiers" placeholder="Rechercher dans la liste…" value="${esc(search)}" oninput="search=this.value;rows()">
${filterOpen?[['type','Opération',data.types],['status','Pièces',states],['logistics','Transport',data.rules.logistics],['customs','Douane',data.rules.customs]].map(([k,n,a])=>`<select aria-label="${n}" onchange="picks['${k}']=this.value;rows()"><option value="">${n}</option>${a.map(v=>`<option ${picks[k]===v?'selected':''}>${v}</option>`).join('')}</select>`).join(''):''}
<button title="Réinitialiser les filtres" aria-label="Réinitialiser" onclick="picks={};search='';draw()">${icon('rotate-ccw')}</button></div>`}
<div class=columnHead><span>Client / Dossier</span><span>Opération</span><span>Pièces reçues</span><span>Transport</span><span>Douane</span><span></span></div><div id=rows></div></section>`}
const empty=t=>`<p class=empty>${t}</p>`
const modeIcon=c=>c.mode.includes('Maritime')?'ship':c.mode==='Aérien'?'plane':c.mode==='Ferroviaire'?'train-front':c.mode==='Véhicule conduit'?'car':'truck'
function meter(c){return `<div class="meter ${docState(c)}" aria-label="${count(c)} pièces sur ${c.docs.length}">${c.docs.map((d,i)=>`<i class="${i<count(c)?'filled':''}"></i>`).join('')}</div>`}
function quickMenu(key){
let c=data.cases.find(x=>x.id===key)
const item=(label,ic,panel,fn='')=>btn(label,ic,"$('modal').close();selectId('"+key+"','"+panel+"');"+fn,'quickItem')
popup(`<h2>${esc(c.client)}</h2><p>${c.id} · ${c.type}</p>${item('Ouvrir le dossier','folder-open','Aperçu')}${item('Documents et analyse','files','Documents')}${closed(c)?'':item('Mettre à jour le suivi','square-pen','Suivi','tracking()')+item('Modifier la fiche','pencil','Suivi','editInfo()')+(needed(c).length?item('Relancer le client','send','Partage',"share('drop')"):'')+item('Scanner par QR code','qr-code','Documents',"share('scan')")}${count(c)?`<a href="/c/${key}/zip">Exporter le ZIP</a>`:''}`)}
function rows(){
const cs=data.cases.filter(c=>(scope==='À contrôler'?!closed(c)&&c.status===scope:scopes[scope](c))&&Object.entries(picks).every(([k,v])=>!v||c[k]===v)&&matches(c,search)).sort((a,b)=>flags(b).length-flags(a).length)
$('rows').innerHTML=cs.slice(0,view==='Accueil'?5:cs.length).map(c=>`<div class=caseWrap><button class=caseRow onclick="selectId('${c.id}')">
<span class=person>${avatar(c)}<span><b>${esc(c.client)}</b><small>${c.id}${c.info.agent?' · '+esc(c.info.agent):''}</small></span></span>
<span><b>${c.type}</b><small>${icon('map-pin')}${esc(c.port)}</small></span>
<span class=quantity><span>${count(c)} / ${c.docs.length} ${c.alerts.length&&!c.done?' · Écart':''}</span>${meter(c)}</span>
<span class=trans>${icon(modeIcon(c))}${c.logistics}</span>
<span><em class="pill ${toneFor(c.customs)}">${c.customs}</em></span><span></span></button><button class=quick aria-label="Actions rapides · ${c.id}" title="Actions rapides" onclick="quickMenu('${c.id}')">${icon('ellipsis')}</button></div>`).join('')||empty('Aucun dossier pour cette sélection.');icons()}
const toneFor=s=>s==='Bloqué'||s==='Anomalie'?'danger':['Mainlevée obtenue','Bon à exporter','Livré','Validé','Reçue'].includes(s)?'positive':['En contrôle','En attente de règlement','En attente d’enlèvement','Incomplet','À contrôler','Client'].includes(s)?'waiting':'neutral'
const pill=s=>`<em class="pill ${toneFor(s)}">${esc(s)}</em>`
const owner=d=>pill(d.file?'Reçue':d.office?'Bureau':'Client')
const docState=c=>count(c)===c.docs.length?'positive':count(c)?'waiting':'neutral'
const plural=(n,label)=>n+' '+label+(n===1?'':'s')
function rankTask({c,t,r}){
if(t==='Douane bloquée')return -100
if(r===0){let n=dueFields(c).find(x=>x.key==='deadline');if(n&&t.startsWith('Fin de franchise'))return n.delta<=1?-90:-40
return c.deadlines.includes(t)?-30:-50}
return r}
function dueFields(c){
let today=new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Algiers'})
return [['deadline','Fin de franchise','returned'],['eta','Arrivée prévue','actual'],['returnDate','Restitution','returned']].flatMap(([key,label,done])=>{
let day=c.info[key],delta=(Date.parse(day)-Date.parse(today))/86400000
if(!day||!Number.isFinite(delta)||c.info[done]||key==='eta'&&c.logistics==='Livré')return []
return [{c,key,label,day,delta}]})}
function openDue(){let first=dueFields(currentFile()).sort((a,b)=>a.delta-b.delta)[0];editInfo(first?.key||'eta')}
function tasks(short){
let list=jobs(),chosen=short?list.filter(({c},i)=>list.findIndex(x=>x.c.id===c.id)===i).slice(0,3):list
return `<section class="box tasks"><div class="flex spread pad"><h2>${short?'Actions prioritaires':'Toutes les actions'} <small>${short?chosen.length:list.length}</small></h2>${short?btn('Tout voir','arrow-right',"nav('Tâches')",'link'):''}</div>${chosen.map(({c,t,r})=>{
let blocked=t==='Douane bloquée',due=c.deadlines.includes(t),issue=r===0&&!blocked&&!due
let [action,label]=blocked?['tracking()','Traiter']:due?["editInfo('"+(dueFields(c).find(x=>t.startsWith(x.label))?.key||"eta")+"')",'Vérifier']:issue?["showIssues()",'Examiner']:r===1?["share('drop')",'Relancer']:["tabView('Documents')",c.status==='À contrôler'?'Vérifier':'Compléter']
let page=blocked||due?'Suivi':r===1?'Partage':'Documents'
return `<button class=entry onclick="selectId('${c.id}','${page}');${action}">
<span class="tile tone${r===0&&!due?2:r===2?3:1}">${icon(blocked?'ban':due?'calendar-clock':issue?'triangle-alert':r===1?'send':'file-text')}</span><span><b>${esc(c.client)}</b><small>${c.id} · ${esc(r===1?plural(needed(c).length,'pièce')+' à demander':t)}</small></span><span class=taskLink>${label} ${icon('arrow-up-right')}</span></button>`}).join('')||empty('Aucune action en attente.')}</section>`}
function upcoming(){
let agenda=activeCases().flatMap(dueFields).sort((a,b)=>a.delta-b.delta)
return `<section class="box agenda"><div class="flex spread pad"><h2>Échéances</h2>${agenda.length?btn('Ajouter une date','plus','chooseDate()','link'):icon('calendar-days')}</div>${agenda.length?agenda.map(({c,key,label,day,delta})=>`<button class=entry onclick="selectId('${c.id}','Suivi');editInfo('${key}')"><span class="dateBlock ${delta<0?'red':delta<3?'soon':''}">${day.slice(8)}/${day.slice(5,7)}</span><span><b>${esc(c.client)}</b><small>${label} · ${delta<0?'En retard':delta===0?'Aujourd’hui':delta===1?'Demain':'J−'+delta}</small></span>${icon('chevron-right')}</button>`).join(''):`<div class=blank>${icon('calendar-plus')}<b>Aucune échéance prévue</b><p>Ajoutez une arrivée, une fin de franchise ou un retour de conteneur.</p>${activeCases().length?btn('Ajouter une date','plus','chooseDate()'):''}</div>`}</section>`}
function chooseDate(){popup(`<h2>Ajouter une échéance</h2><label>Type de date<select id=dueType style="width:100%;margin:8px 0 18px"><option value=eta>Arrivée prévue</option><option value=deadline>Fin de franchise</option><option value=returnDate>Retour de conteneur</option></select></label><p>Choisissez le dossier concerné.</p>${activeCases().map(c=>`<button class=entry onclick="pickDue('${c.id}')">${avatar(c)}<b>${esc(c.client)}</b>${c.id} ${icon('arrow-right')}</button>`).join('')}`)}
function pickDue(key){let focus=$('dueType').value;$('modal').close();selectId(key,'Suivi');editInfo(focus)}

function library(){return `<section class="box library"><div class="flex spread pad"><h2>${view==='Clients'?'Répertoire des clients':'Pièces reçues'}</h2><input type=search placeholder="Client, dossier, pièce…" aria-label="Recherche" oninput="libraryQuery=this.value;libraryRows()" value="${esc(libraryQuery)}"></div><div id=libraryRows></div></section>`}
function libraryRows(){
let cs=data.cases.filter(c=>matches(c,libraryQuery))
$('libraryRows').innerHTML=view==='Clients'?[...new Set(cs.map(c=>c.client))].map(name=>`<details open><summary>${esc(name)}</summary>${cs.filter(c=>c.client===name).map(c=>`<button class=entry onclick="selectId('${c.id}')"><b>${c.id}</b>${c.type} · ${esc(c.port)} ${badge(c)} ${icon('arrow-right')}</button>`).join('')}</details>`).join('')||empty('Aucun client trouvé.'):cs.flatMap(c=>c.docs.map((d,i)=>d.file&& (fold(d.name+' '+c.client+' '+c.id+' '+(c.info.nif||'')+' '+Object.values(d.values||{}).join(' ')).includes(fold(libraryQuery)))?`<div class=entry>${icon('file-text')}<button class=plain onclick="selectId('${c.id}','Documents')"><span><b>${esc(d.name)}</b><small>${esc(c.client)} · ${c.id} · ${sizeText(d.size)}</small></span></button><a href="/c/${c.id}/file/${i}" aria-label="Télécharger">${icon('download')}</a></div>`:'')).join('')||empty('Aucune pièce reçue pour cette sélection.')
icons()}
function tabView(v){pane=v;detail();if(window.scrollY>210)window.scrollTo(0,70)}
function showIssues(){tabView('Documents');if(window.innerWidth<=930)document.querySelector('.comparison').scrollIntoView({block:'start'})}
function summaryInfo(c,keys){
return `<dl>${keys.filter(k=>c.fields[k]).map(k=>`<div><dt>${esc(c.fields[k][0])}</dt><dd>${c.info[k]?esc(c.info[k]):closed(c)?'Non renseigné':btn(k==='agent'?'Assigner':k==='eta'?'Ajouter une arrivée':'Ajouter','plus',"editInfo('"+k+"')",'inlineAdd')}</dd></div>`).join('')}</dl>`}
function historyPanel(c,limit=Infinity){return `<section class="box timeline"><div class="flex spread"><h2>Historique</h2>${limit!==Infinity?btn('Tout voir','arrow-right',"tabView('Historique')",'link'):''}</div>${c.history.slice(0,limit).map(t=>{let parts=t.split(' · ');return `<div><small>${esc(parts.length>1?parts.shift():'')}</small>${esc(parts.join(' · '))}</div>`}).join('')}</section>`}
function transfer(c){
return `<section class="box sharing"><h2>Collecte et suivi</h2><p>${needed(c).length?needed(c).length+' pièce'+(needed(c).length>1?'s':'')+' à demander au client.':'Toutes les pièces client sont reçues.'}</p>${closed(c)?'Les liens sont désactivés sur les archives.':`${btn('Créer un lien de dépôt','link',"share('drop')",'green')}${btn('Partager le suivi','eye',"share('view')")}${btn('Scanner par QR code','qr-code',"share('scan')")}${btn('Révoquer les liens','lock',"action('revoke')")}<small>Liens client valables 24 h sur le même Wi-Fi privé. Le QR du scanner expire après 10 minutes.</small>`}</section>`}
function docPanel(c){
let vehicle=c.type==='Import véhicule'
return `<section class="box papers"><div class="flex spread"><h2>${token&&data.mode!=='scan'?'Vos pièces':'Pièces du dossier'}</h2><b>${count(c)} / ${c.docs.length}</b></div>${meter(c)}
${c.docs.map((d,i)=>`<div class="doc ${d.file?'received':'missing'}">${!token?owner(d):''}<b>${icon(d.file?'circle-check':'file-text')} ${esc(d.name)}</b>${d.requestNote?`<p class=warn>${esc(d.requestNote)}</p>`:''}<small>${d.file?'Reçue':'À fournir'} ${!token&&d.file?' · '+Math.ceil(d.size/1024)+' Ko · '+d.chars+' caractères lus':''}</small>
${!token&&vehicle&&/^(Facture|Carte grise)/.test(d.name)&&d.file?`<p><code>${d.vin||'VIN non lu · contrôle manuel'}</code></p>`:''}
<div class=flex>${!closed(c)&&(!token||(!d.file&&data.mode!=='view'))?btn(d.file?'Remplacer':'Importer','upload','pick('+(d.index??i)+',false)')+btn('Scanner','camera','pick('+(d.index??i)+',true)',token?'green':''):''}
${!token&&!closed(c)&&!d.file&&!d.office?btn('Relancer','send',"share('drop',"+i+")"):''}${!token&&!closed(c)&&!d.file?`<details><summary>Gérer</summary>${btn(d.office?'Confier au client':'Gérer au bureau','users','changeOwner('+i+')')}${btn('Non applicable','minus-circle','exempt('+i+')')}</details>`:''}
${!token&&d.file?`<a href="/${route('file/'+i)}">Télécharger</a>`+btn('Compresser / Recadrer','crop','rework('+i+')')+(closed(c)?'':d.office?btn('Redemander','refresh-cw',"action('request',"+i+")"):btn('Redemander','refresh-cw','requestFix('+i+',-1)')):''}</div></div>`).join('')}
${token?(data.mode==='view'?'Suivi en lecture seule.':'<small>Aperçu avant envoi · PDF, JPEG ou PNG · 12 Mo maximum</small>'):`<div class=flex>${closed(c)?'':btn('Ajouter une pièce','plus','addDoc()')}${!c.done&&count(c)===c.docs.length?btn('Valider après vérification','check',"approve()",'green'):''}${count(c)?`<a href="/${route('zip')}">Exporter le ZIP</a>`:''}</div>`}</section>`}
function detail(){
let c=currentFile()
if(token){
document.querySelector('header .brand').outerHTML=brand
let remaining=c.docs.length-count(c)
let intro=data.mode==='view'?'Suivi en lecture seule':remaining?(remaining+' pièce'+(remaining>1?'s':'')+' à fournir'):'Toutes vos pièces ont été reçues.'
$('root').innerHTML=`<small>${c.id} · ${c.type} · ${esc(c.port)}</small><h1>${esc(c.client)}</h1><p class="portalMsg">${icon(remaining?'file-text':'circle-check')}${intro}</p>${data.mode==='view'?statusBox(c):''}${docPanel(c)}${data.mode==='view'?'':statusBox(c)}`;icons();return}
dossier(c)}
const groupFields=[
['Dossier et opérateur',['agent','regime','category','structure','rc','cnrc','nif','supplier','usage','notes']],
['Dates et échéances',['etd','eta','actual','deadline','returnDate','returned','release']],
['Transport et trajet',['carrier','transport','container','seal','departure','arrival','delivery','incoterm','policy']],
['Marchandises',['product','origin','dest','packing','packages','quantity','gross','net','volume','vin']],
['Facturation et banque',['invoice','value','currency','payment','bank','ref']],
['Formalités et règlement',['declaration','compliance','code','duty','vat','other','caci','permit','d15']]]
function editInfo(focus='agent'){
let c=currentFile(),v=c.info
function field(k){let [label,...opts]=c.fields[k],date=groupFields[1][1].includes(k)
return `<label>${esc(label)}${opts.length?`<select name="${k}"><option value="">À préciser</option>${opts.map(o=>`<option ${o===v[k]?'selected':''}>${esc(o)}</option>`).join('')}</select>`:`<input type="${date?'date':'text'}" name="${k}" maxlength=140 ${k==='code'?'pattern="[0-9]{10}"':''} value="${esc(v[k]||'')}">`}</label>`}
popup(`<h2>Fiche interne · ${c.id}</h2><p>${esc(c.client)} · informations réservées au bureau</p>
<form id=caseForm onsubmit="event.preventDefault();saveInfo(this)">${groupFields.map(([title,group])=>{
let keys=group.filter(k=>c.fields[k]);if(!keys.length)return ''
return `<details ${keys.includes(focus)?'open':''}><summary>${title} <small>${keys.filter(k=>v[k]).length} / ${keys.length}</small></summary><div class=fieldgrid>${keys.map(field).join('')}</div></details>`}).join('')}<div class=saveLine><button class=green>Enregistrer la fiche</button></div></form>`)
$('caseForm').addEventListener('invalid',e=>{e.target.closest('details').open=true},true)
let el=$('caseForm').elements.namedItem(focus)
el?.focus({preventScroll:true});if(el&&focus!=='agent')el.scrollIntoView({block:'center'})}
function stagePicker(k){
let c=currentFile()
if(closed(c)&&k===c.step)return
popup(`<small>${c.id} · Étape ${k+1} sur ${steps(c).length}</small><h2>${steps(c)[k]}</h2><p>${closed(c)?'Rouvrir le dossier à cette étape ?':k===steps(c).length-1?'La clôture désactive les liens de partage. Validez les pièces avant de clôturer.':'Étape actuelle · '+steps(c)[c.step]+'. Le changement sera enregistré dans l’historique.'}</p><div id=stageError class=red></div>${btn(closed(c)?'Rouvrir le dossier':k===steps(c).length-1?'Clôturer le dossier':'Confirmer cette étape','check','saveStage('+k+')','green')}`)}
async function saveStage(k){try{await api(route('step'),{index:k});$('modal').close();await refresh();notify('Étape enregistrée')}catch(e){$('stageError').textContent=e.message}}
function tracker(c){
let short=['Ouverture','Collecte','Vérification','Préparation','Déclaration','Contrôle',...(c.type==='Export'?['Bon à exporter','Embarquement']:['Règlement','Mainlevée','Enlèvement']),'Clôture']
return `<section class="box tracker"><div class="flex spread"><div><small>Étape ${c.step+1} sur ${steps(c).length}</small><h2>${steps(c)[c.step]}</h2></div><div class=flex>${closed(c)?btn('Rouvrir','archive-restore','stagePicker('+(c.step-1)+')'):btn('Mettre à jour le suivi','square-pen','tracking()')}</div></div>
<div class=stepper>${steps(c).map((st,i)=>`<button class="${i<c.step?'past':i===c.step?'now':''}" title="${st}" aria-label="${st}" ${i===c.step?'aria-current="step" disabled':''} onclick="stagePicker(${i})"><span>${i<c.step?icon('check'):i+1}</span>${short[i]}</button>`).join('')}</div>
<div class=trackline>${[['Documents',c.status,"tabView('Documents')"],['Transport',c.logistics,'tracking()'],['Douane',c.customs,'tracking()']].map(([n,v,fn])=>`<button ${closed(c)?'disabled':''} onclick="${fn}">${n} ${pill(v)} ${closed(c)?'':icon('chevron-down')}</button>`).join('')}</div></section>`}
function recommendation(c){
if(closed(c))return ''
let num=needed(c).length,office=c.docs.filter(x=>!x.file&&x.office).length
let [title,label,act,ico,cls]=c.customs==='Bloqué'?['Blocage en douane','Examiner le suivi','tracking()','ban','risk']:
c.alerts.length&&!c.done?[plural(c.alerts.length,'alerte')+' à examiner','Examiner les anomalies',"showIssues()",'triangle-alert','risk']:
c.deadlines.length?[c.deadlines[0],'Vérifier les dates',"openDue()",'calendar-clock','due']:
num?[plural(num,'pièce')+' à fournir par le client','Relancer le client',"share('drop')",'send','due']:
office?[plural(office,'pièce')+' à compléter au bureau','Ajouter les pièces',"tabView('Documents')",'file-plus','due']:
!c.done?['Toutes les pièces sont reçues','Vérifier les pièces',"tabView('Documents')",'clipboard-check','']:
c.logistics==='Livré'&&['Mainlevée obtenue','Bon à exporter'].includes(c.customs)?['Livraison et autorisation confirmées','Clôturer le dossier','stagePicker('+(steps(c).length-1)+')','archive','']:
c.customs==='Mainlevée obtenue'?['Mainlevée obtenue','Organiser l’enlèvement',"editInfo('delivery')",'truck','']:
c.customs==='Non déclaré'?['Pièces validées au bureau','Préparer la déclaration',"editInfo('declaration')",'file-check','']:
['Suivi à confirmer','Actualiser le suivi','tracking()','list-checks','']
return `<div class="suggest ${cls}"><span class=tile>${icon(ico)}</span><div><small>PROCHAINE ACTION</small><h2>${esc(title)}</h2></div>${btn(label,'arrow-right',act,'green')}</div>`}
function dossier(c){
let tabs=['Aperçu','Documents','Suivi','Partage','Historique'],content='',edit=closed(c)?'':btn('Modifier la fiche','pencil','editInfo()')
if(pane==='Aperçu')content=`${recommendation(c)}${tracker(c)}
<div class=split><section class="box checklist"><div class="flex spread"><h2>Pièces reçues · ${count(c)}/${c.docs.length}</h2>${btn('Documents','arrow-right',"tabView('Documents')",'link')}</div>${meter(c)}
${c.docs.map((d,i)=>`<div class=checkrow><button onclick="openPaper(${i})">${icon(d.file?'circle-check':'circle-dashed')}${esc(d.name)}</button>${owner(d)}${!d.office&&!d.file&&!closed(c)?btn('Relancer','send',"share('drop',"+i+")",'link'):''}</div>`).join('')}</section>
<section class=box><h2>Fiche du dossier</h2>${summaryInfo(c,['agent','regime','category','product','eta'])}${edit}</section></div>`
if(pane==='Documents')content=`<div class="split reviewLayout">${docPanel(c)}<section class="box comparison"><h2>Contrôles et écarts</h2>${alerts(c)}${findings(c)}${!tableRows(c).length?empty('Aucune valeur à comparer. Ajoutez des pièces ou relisez les documents reçus.'):''}
<details><summary>Contrôles manuels</summary>${c.type==='Import véhicule'?'Vérifiez l’identité, la date du justificatif et l’agrément de l’expert.':'Comparez les références, les unités et les quantités sur les originaux.'}</details></section></div>`
if(pane==='Suivi')content=`${tracker(c)}<div class="split follow"><section class=box><div class="flex spread"><h2>Expédition</h2>${edit}</div>${[1,2,3].map(i=>`<h3>${groupFields[i][0]}</h3>${summaryInfo(c,groupFields[i][1])}`).join('')}</section><section class=box><h2>Douane et opérateur</h2>${[5,0,4].map(i=>`<h3>${groupFields[i][0]}</h3>${summaryInfo(c,groupFields[i][1])}`).join('')}${closed(c)?'':infoPanel(c)}<div class=flex><a href="https://www.douane.gov.dz/" target=_blank>Douanes</a><a href="https://www.caci.dz/" target=_blank>CACI</a><a href="https://www.mcepe.gov.dz/" target=_blank>Commerce extérieur</a></div></section></div>`
if(pane==='Partage')content=`<div class=split><section class=box><h2>Pièces à fournir par le client</h2>${needed(c).map(d=>`<div class=entry>${icon('file-clock')}<b>${esc(d.name)}</b>${esc(d.requestNote||'')}</div>`).join('')||empty('Toutes les pièces client sont reçues.')}</section>${transfer(c)}</div>`
if(pane==='Historique')content=historyPanel(c)
$('root').innerHTML=`<button class=back onclick="selectId('')">${icon('arrow-left')}${labelOf(view)}</button><div class="flex spread headline"><div><small>${c.id} · ${c.type} · ${c.mode} · ${esc(c.port)}</small><h1>${esc(c.client)}</h1></div><div class=flex>${badge(c)}${closed(c)?'':btn('Analyse intelligente','scan-text','analysisStart()',pane==='Documents'&&(c.done||count(c)<c.docs.length)?'green':'')}</div></div>
<div class=tabs>${tabs.map((t,i)=>`<button class="${pane===t?'current':''}" onclick="tabView('${t}')">${['Aperçu','Documents et analyse','Suivi opérationnel','Partage','Historique'][i]}${t==='Documents'&&c.alerts.length&&!c.done?`<em>${c.alerts.length}</em>`:''}</button>`).join('')}</div>${content}`
icons()
let strip=document.querySelector('.tabs');strip.scrollLeft=strip.querySelector('.current').offsetLeft-strip.offsetLeft-20
let step=document.querySelector('.stepper .now');if(step)step.parentElement.scrollLeft=step.offsetLeft-step.parentElement.offsetLeft-90}
function openPaper(i){tabView('Documents');document.querySelectorAll('.papers .doc')[i]?.scrollIntoView({block:'center'})}

