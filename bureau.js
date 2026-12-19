const {types,fields,checklist}=require('./knowledge')
const logistics=['En préparation','En transit','Arrivé','En attente d’enlèvement','Livré']
const customs=['Non déclaré','Déclaration déposée','En contrôle','En attente de règlement','Mainlevée obtenue','Bon à exporter','Bloqué']
const categories={'Marchandise générale':[], 'Agroalimentaire':['Certificat sanitaire ou phytosanitaire'],'Radio et télécoms':['Homologation produit'],'Dispositifs médicaux':['Autorisation sectorielle'],'Cosmétiques':['Autorisation préalable'],'Machines et équipements':['Certificat technique'],'Matières dangereuses':['Fiche de données de sécurité','Déclaration de marchandises dangereuses'],'Textile':[]}
const regimes=['Mise à la consommation','Exportation définitive','Admission temporaire','Entrepôt douanier','Perfectionnement actif','Autre régime']
for(const [key,t] of Object.entries(types)){
t.previous=t.steps
t.steps=['Ouverture','Collecte des pièces','Vérification documentaire','Préparation du dédouanement','Dépôt de la déclaration','Contrôle douanier',...(key==='Export'?['Bon à exporter','Embarquement et suivi']:['Liquidation et règlement','Mainlevée','Enlèvement et livraison']),'Clôture et archivage']
if(key!=='Import véhicule'){
t.modes=[...t.modes,'Express','Ferroviaire','Multimodal']
t.options=[...new Set([...t.options,...Object.values(categories).flat(),'Attestation d’assurance'])]
if(key==='Export'){t.client=t.client.slice(0,2);t.options.unshift('Certificat d’origine CACI');t.office=['Déclaration d’exportation']}
}}
const rules={logistics,customs,categories,regimes}
function docs(type,mode,options){
const list=checklist(type,mode,options)
const extra={Express:'Bordereau express',Ferroviaire:'Lettre de voiture ferroviaire',Multimodal:'Document de transport multimodal'}[mode]
if(extra)list.push({office:true,name:extra})
return list}
function init(c,b={}){
let t=types[c.type]
if(c.schema===4)return
let old=t.previous[c.step]
Object.assign(c,{schema:4,info:{...(c.info||{})},step:0,logistics:logistics[0],customs:customs[0]})
Object.assign(c.info,{agent:String(b.agent||'').slice(0,60),category:c.type==='Import véhicule'?'Véhicule':Object.hasOwn(categories,b.category)?b.category:Object.keys(categories)[0],regime:regimes.includes(b.regime)?b.regime:regimes[+(c.type==='Export')],incoterm:String(b.incoterm||c.info.incoterm||'').slice(0,60)})
if(!b.client)c.history.unshift('Parcours précédent · '+old+' · étape bureau à confirmer')
}
function form(type){
let v=type==='Import véhicule'
return {currency:['Devise'],quantity:['Quantité'],invoice:['Référence facture'],vin:['VIN'],agent:['Responsable'],regime:['Régime',...regimes],...(!v?{category:['Catégorie',...Object.keys(categories)]}:{}),supplier:['Fournisseur'],carrier:['Transporteur'],transport:['Référence B/L, AWB ou transport'],container:['Conteneur'],seal:['Scellé'],departure:['Départ'],arrival:['Arrivée'],delivery:['Livraison finale'],etd:['Départ prévu · ETD'],eta:['Arrivée prévue · ETA'],actual:['Arrivée effective'],deadline:['Fin de franchise'],returnDate:['Retour conteneur prévu'],returned:['Retour effectué'],packages:['Nombre de colis'],packing:['Emballage'],gross:['Poids brut (kg)'],net:['Poids net (kg)'],volume:['Volume (m³)'],policy:['Assurance et référence'],declaration:['Déclaration douanière'],release:['Date de mainlevée ou bon à exporter'],notes:['Consigne interne'],...fields(type)}
}
function extract(raw){
const s=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase(),o={}
const patterns={colis:/(?:NOMBRE DE COLIS|NB[. ]*COLIS|COLIS|PACKAGES|CARTONS|NUMBER OF PACKAGES)\s*[:=-]?\s*(\d+)/,quantité:/(?:QUANTITE|QUANTITY|QTY)\s*[:=-]?\s*(\d+)/,brut:/(?:POIDS BRUT|GROSS WEIGHT)\s*(?:\(KG\))?\s*[:=-]?\s*([\d., ]+)\s*(KGS?|TONNES?|T)\b/,net:/(?:POIDS NET|NET WEIGHT)\s*(?:\(KG\))?\s*[:=-]?\s*([\d., ]+)\s*(KGS?|TONNES?|T)\b/,NIF:/\bNIF\s*[:=-]?\s*(\d{8,20})/,conteneur:/\b([A-Z]{3}[UJZ]\d{7})\b/,Incoterm:/(?<!(?:SUB[- ]?TOTAL|SOUS[- ]?TOTAL|VALUE|VALEUR)\s*)\b(CIF|CIP|FOB|FCA|DAP|DDP|CFR|CPT|EXW|FAS|DPU)\b/,devise:/\b(EUR|USD|CNY|DZD|GBP)\b/}
for(let [k,re] of Object.entries(patterns)){let m=s.match(re);if(!m)continue
if(m[2]){let val=Number(m[1].replaceAll(' ','').replace(',','.'));if(Number.isFinite(val))o[k]=val*(m[2][0]==='T'?1000:1)}
else o[k]=m[1]}
return o}
// Contrôle d’un dossier. Chaque constat a un niveau :
// critical = écart à justifier · check = à vérifier à la main · info = cohérence confirmée.
const M=require('./match'),G=require('./goods')
const COMMERCIAL=/^(Facture commerciale|Liste de colisage|Connaissement|Lettre de|Document de transport|Bordereau)/
const TRANSPORT=/^(Connaissement|Lettre de|Document de transport|Bordereau)/
const EXPECT=[[/^Facture commerciale/,['montant']],[/^Liste de colisage/,['colis','brut']],[TRANSPORT,['colis','brut']]]
const LABEL={colis:'colis',brut:'poids brut',net:'poids net',montant:'montant',quantité:'quantité'}
const UNIT={brut:' kg',net:' kg'}
const cos=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const fmt=n=>Number(n).toLocaleString('fr-FR')
function inspect(c,opt={}){
let v=c.info||{},F=[],deadlines=[],seen=new Set(),equivalent={},aliases=opt.aliases||[]
const add=(level,text,more={})=>{if(!F.some(f=>f.text===text))F.push({level,text,...more})}
const A=require('./intelligence'),docs=c.docs.filter(d=>d.file),vehicle=c.type==='Import véhicule'
const found={}
for(let d of docs){
if(d.hash&&seen.has(d.hash))add('critical','Doublon exact · '+d.name)
if(d.hash)seen.add(d.hash)
let vals=d.values||{}
let party=c.type==='Export'?vals.fournisseur:vals.client
if(party&&/^(TO (THE )?ORDER|A L.ORDRE)\b/i.test(A.norm(party)))party=vals.notify||null
if(party){let r=M.sameName(party,c.client,aliases)
if(r.verdict==='different')add('critical','Client à vérifier · '+d.name+' · '+party)
else if(r.verdict==='probable')add('check','Client probablement identique, écrit autrement · '+d.name+' · '+party+' ≈ '+c.client+' · à confirmer',{alias:[party,c.client]})}
if(vals.NIF&&v.nif&&vals.NIF!==v.nif)add('critical','NIF différent · '+d.name)
if(d.warnings?.length)add('check',d.name+' · '+d.warnings.join(' · '))
// net > brut sur une même pièce : erreur de la pièce ou lecture fautive ; on le signale et on écarte ces poids des comparaisons
if(+vals.net>+vals.brut){add('critical','Poids net supérieur au brut · '+d.name+' · '+fmt(vals.net)+' kg contre '+fmt(vals.brut)+' kg · erreur sur la pièce ou lecture à vérifier');vals={...vals};delete vals.brut;delete vals.net}
if(vals.conteneur&&!validContainer(String(vals.conteneur).toUpperCase()))add('critical','Conteneur '+vals.conteneur+' · clé de contrôle ISO 6346 fausse · '+d.name)
// arithmétique de la facture
let w=d.extra?.words||{}
if(w.montant&&vals.montant&&Math.abs(w.montant-vals.montant)>1)add('critical','Montant en lettres ('+fmt(w.montant)+') différent du montant en chiffres ('+fmt(vals.montant)+') · '+d.name)
if(w.colis&&vals.colis&&w.colis!==+vals.colis)add('critical','Colis en lettres ('+fmt(w.colis)+') différent des colis en chiffres ('+fmt(vals.colis)+') · '+d.name)
// prix mal lu par l'OCR (un « 0 » lu « 9 », par exemple) : si montant ÷ quantité donne un prix rond qui ne diffère que d'un caractère,
// c'est une lecture, pas une erreur de calcul ; un montant sans commune mesure avec quantité × prix est illisible, pas faux
const oneChar=(a,b)=>a.length===b.length&&[...a].filter((ch,i)=>ch!==b[i]).length===1
let items=(d.extra?.items||[]).filter(x=>x.a!=null).map(x=>{if(!x.q||!x.p||Math.abs(x.q*x.p-x.a)<=Math.max(1,x.a*.005))return x
const fix=x.a/x.q;if(Math.abs(fix*100-Math.round(fix*100))<1e-6&&oneChar(fix.toFixed(2),Number(x.p).toFixed(2)))return {...x,p:+fix.toFixed(2),lu:x.p}
if(x.a<x.q*x.p/5||x.a>x.q*x.p*5)return {...x,illisible:true};return x})
let unread=items.some(x=>x.illisible);items=items.filter(x=>!x.illisible)
let qp=items.filter(x=>x.q&&x.p),good=qp.filter(x=>Math.abs(x.q*x.p-x.a)<=Math.max(1,x.a*.005))
// lignes lues de façon fiable seulement : la majorité doit tomber juste, sinon on s'abstient (lecture, pas fraude)
let reliable=qp.length>=2&&qp.length>=items.length*.8&&good.length>=qp.length*2/3
if(reliable)for(let x of items)if(x.q&&x.p&&Math.abs(x.q*x.p-x.a)>Math.max(1,x.a*.005))add('critical','Ligne de facture fausse · '+fmt(x.q)+' × '+fmt(x.p)+' = '+fmt(+(x.q*x.p).toFixed(2))+', pas '+fmt(x.a)+' · '+d.name)
if(reliable&&!unread&&vals.montant){let sum=+items.reduce((a,x)=>a+x.a,0).toFixed(2),am=d.extra?.amounts||{},near=x=>x!=null&&Math.abs(sum-x)<=Math.max(1,sum*.005)
if(!near(vals.montant)&&!near(am.soustotal)&&!near(vals.montant-(am.fret||0)-(am.assurance||0)))add('critical','Total facture '+fmt(vals.montant)+' ≠ somme des lignes '+fmt(sum)+' · '+d.name)}
if(vehicle){if(!/^(Facture|Carte grise)/.test(d.name)||!d.vin)continue;(found.VIN??=[]).push([d.name,d.vin,d]);continue}
let commercial=COMMERCIAL.test(d.name),origin=/^Certificat d.origine/.test(d.name)
if(!commercial&&!origin)continue
for(let [k,val] of Object.entries(vals)){if(origin&&k!=='origine')continue;(found[k]??=[]).push([d.name,val,d])}
// pièces lisibles mais valeur clé absente : on le dit au lieu de se taire
if(commercial)for(let [re,keys] of EXPECT)if(re.test(d.name))for(let k of keys)if(vals[k]==null&&(k==='montant'||docs.some(o=>o!==d&&o.values?.[k]!=null)))add('check',(k==='montant'?'Montant introuvable sur ':'Non lu · '+LABEL[k]+' sur ')+d.name+' · contrôle manuel')}
// valeurs saisies sur la fiche du dossier
for(let [key,field] of Object.entries({NIF:'nif',conteneur:'container',Incoterm:'incoterm',brut:'gross',net:'net',colis:'packages',tarif:'code',origine:'origin'}))
if(v[field])(found[key]??=[]).push(['Fiche',key==='Incoterm'?v[field].toUpperCase().trim().split(' ')[0]:['brut','net','colis'].includes(key)?+String(v[field]).replace(/\s/g,'').replace(',','.'):v[field],null])
for(let [k,rows] of Object.entries(found)){
if(rows.length<2){continue}
let list=rows.map(([n,x])=>n+' → '+(typeof x==='number'?fmt(x)+(UNIT[k]||''):x)).join(' / ')
if(['colis','brut','net','montant','quantité'].includes(k)){
let nums=rows.map(r=>+r[1]).filter(Number.isFinite),lo=Math.min(...nums),hi=Math.max(...nums)
if(hi-lo<=Math.max(.5,hi*.0005)){equivalent[k]=true;continue}
let ratio=hi/lo
if(Math.abs(ratio-1000)<1||Math.abs(ratio-100)<.1)add('check','Lecture douteuse · '+LABEL[k]+' : facteur '+Math.round(ratio)+' entre pièces, séparateur de milliers probable · '+list)
else add('critical','Écart '+k+' · '+rows.map(([n,x])=>n+' → '+x+(UNIT[k]||'')).join(' / '))
continue}
if(k==='produit'){
let worst=1,pair=null
for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
let a=rows[i][2]?.goods,b=rows[j][2]?.goods,sim=A.norm(rows[i][1])===A.norm(rows[j][1])?1:null
// facture à plusieurs lignes : sa « désignation » n'est que la première ligne ; seule la famille se compare
const multi=d=>(d?.extra?.items?.length||0)>=2||(d?.extra?.amounts?.lignes||0)>=2
if(sim==null&&(multi(rows[i][2])||multi(rows[j][2]))){if(a?.family&&b?.family&&a.family!==b.family)sim=.55;else continue}
if(sim==null&&a?.vec&&b?.vec)sim=cos(a.vec,b.vec)
// le sens (modèle) et la famille (dictionnaire) se complètent
if(sim!==1&&a?.family&&b?.family)sim=a.family===b.family?Math.max(sim??0,.85):Math.min(sim??1,.3)
if(sim!=null&&sim<worst){worst=sim;pair=[rows[i],rows[j]]}}
if(worst>=.7){equivalent.produit=true;if(pair||rows.some(r=>A.norm(r[1])!==A.norm(rows[0][1])))add('info','Désignations équivalentes · '+rows.map(r=>r[1]).join(' ≈ ')+(pair?' · similarité '+worst.toFixed(2):''))}
else if(worst>=.5)add('check','Désignations à comparer · '+list+' · similarité '+worst.toFixed(2))
else add('critical','Écart produit · '+list+(pair?' · similarité '+worst.toFixed(2):''))
continue}
if(k==='client'&&c.type==='Export'){continue}
if(k==='client'){rows=rows.filter(r=>!/^(TO (THE )?ORDER|A L.ORDRE)\b/.test(A.norm(r[1])));equivalent.client=rows.every(r=>M.sameName(r[1],c.client,aliases).verdict!=='different');continue}
if(k==='fournisseur'&&c.type==='Export'){equivalent.fournisseur=rows.every(r=>M.sameName(r[1],c.client,aliases).verdict!=='different');continue}
if(k==='fournisseur'){let bad=rows.find(r=>M.sameName(r[1],rows[0][1],aliases).verdict==='different');if(bad)add('check','Fournisseur différent · '+list);else equivalent.fournisseur=true;continue}
if(k==='origine'){let cs=new Set(rows.map(r=>M.country(r[1])));if(cs.size>1)add('critical','Écart origine · '+list);else equivalent.origine=true;continue}
if(k==='tarif'){let cs=new Set(rows.map(r=>String(r[1]).replace(/\D/g,'').slice(0,6)));if(cs.size>1)add('critical','Écart position tarifaire · '+list);continue}
if(k==='Incoterm'){let cs=new Set(rows.map(r=>String(r[1]).toUpperCase().split(' ')[0]));if(cs.size>1)add('critical','Écart Incoterm · '+list);continue}
if(k==='VIN'||k==='NIF'||k==='conteneur'||k==='transport'||k==='devise'){let cs=new Set(rows.map(r=>String(r[1]).toUpperCase().replace(/[^A-Z0-9]/g,'')));if(cs.size>1)add('critical','Écart '+k+' · '+list);continue}
if(k==='notify')continue
let vs=rows.map(r=>A.norm(r[1]).replace(/[^\p{L}\d ]/gu,' ').replace(/\s+/g,' ').trim()),same=vs.every(a=>vs.every(b=>a.includes(b)||b.includes(a)))
if(!same)add('check','Valeurs différentes · '+k+' · '+list)}
// marchandise : famille, position tarifaire, poids moyen par colis
let gd=docs.map(d=>d.goods).find(g=>g?.family)
let fam=gd&&G.byId(gd.family),product=docs.map(d=>d.values?.produit).find(Boolean)
let declared=docs.map(d=>d.values?.tarif).find(Boolean)||v.code
if(fam&&declared&&!G.tariffOk(fam,declared))add('critical','Position tarifaire '+declared+' incohérente avec « '+product+' » · famille '+fam.label+', attendu SH '+fam.hs.slice(0,4).join(', ')+(fam.hs.length>4?'…':''))
let ref=docs.find(d=>/^Liste de colisage/.test(d.name)&&d.values?.brut&&d.values?.colis)||docs.find(d=>d.values?.brut&&d.values?.colis)
if(fam&&ref){let kg=ref.values.brut/ref.values.colis
if(kg<fam.kg[0]*.8||kg>fam.kg[1]*1.25)add('check','Poids moyen '+fmt(+kg.toFixed(1))+' kg par colis inhabituel pour '+fam.label.toLowerCase()+' (habituel '+fam.kg[0]+' à '+fmt(fam.kg[1])+' kg) · '+ref.name)}
if(fam&&gd)add('info','Marchandise reconnue · '+fam.label+(gd.score?' · modèle local '+gd.score.toFixed(2):'')+(gd.by?' · '+gd.by:''))
if(+v.net>+v.gross&&v.gross)add('critical','Fiche · poids net supérieur au brut')
if(v.etd&&v.eta&&v.etd>v.eta)add('critical','Arrivée prévue avant le départ')
let inc=found.Incoterm?.map(x=>String(x[1]).toUpperCase().split(' ')[0])||[]
if(!c.mode.startsWith('Maritime')&&inc.some(x=>['CIF','FOB','FAS','CFR'].includes(x)))add('check','Incoterm maritime · vérifier le mode et le trajet contractuel')
if(inc.some(x=>['CIF','CIP'].includes(x))&&!v.policy&&!c.docs.some(d=>d.name.includes('assurance')&&d.file))add('check','Assurance à vérifier pour CIF ou CIP')
if(v.container&&!validContainer(v.container.toUpperCase()))add('critical','Conteneur · format ou clé ISO 6346 à vérifier')
let today=new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Algiers'})
for(let [date,name] of [[!v.actual&&c.logistics!==logistics[4]&&v.eta,'Arrivée prévue'],[!v.returned&&v.deadline,'Fin de franchise'],[!v.returned&&v.returnDate,'Retour conteneur']]){
let n=(Date.parse(date)-Date.parse(today))/86400000
if(date&&n<=3&&c.step!==types[c.type].steps.length-1)deadlines.push(name+' · '+(n<0?'dépassée de '+(-n)+' j':n?'dans '+n+' j':'aujourd’hui'))}
F.sort((a,b)=>['critical','check','info'].indexOf(a.level)-['critical','check','info'].indexOf(b.level))
let alerts=F.filter(f=>f.level!=='info').map(f=>f.text),crit=F.filter(f=>f.level==='critical').length
let risk=Math.min(100,crit*25+(alerts.length-crit)*8)
return {alerts,findings:F,equivalent,risk,deadlines,status:c.done?'Validé':crit?'Anomalie':alerts.length?'À vérifier':c.docs.some(d=>!d.file)?'Incomplet':'À contrôler'}}
function validContainer(s){
if(!/^[A-Z]{3}[UJZ]\d{7}$/.test(s))return false
return [...s.slice(0,10)].reduce((a,ch,i)=>a+2**i*(isNaN(+ch)?'0123456789A_BCDEFGHIJK_LMNOPQRSTU_VWXYZ'.indexOf(ch):+ch),0)%11%10===+s[10]}
module.exports={docs,form,init,inspect,rules,extract}
