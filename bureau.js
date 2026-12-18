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
const patterns={colis:/(?:NOMBRE DE COLIS|NB[. ]*COLIS|COLIS|PACKAGES|CARTONS|NUMBER OF PACKAGES)\s*[:=-]?\s*(\d+)/,quantité:/(?:QUANTITE|QUANTITY|QTY)\s*[:=-]?\s*(\d+)/,brut:/(?:POIDS BRUT|GROSS WEIGHT)\s*(?:\(KG\))?\s*[:=-]?\s*([\d., ]+)\s*(KGS?|TONNES?|T)\b/,net:/(?:POIDS NET|NET WEIGHT)\s*(?:\(KG\))?\s*[:=-]?\s*([\d., ]+)\s*(KGS?|TONNES?|T)\b/,NIF:/\bNIF\s*[:=-]?\s*(\d{8,20})/,conteneur:/\b([A-Z]{3}[UJZ]\d{7})\b/,Incoterm:/\b(CIF|CIP|FOB|FCA|DAP|DDP|CFR|CPT|EXW|FAS|DPU)\b/,devise:/\b(EUR|USD|CNY|DZD|GBP)\b/}
for(let [k,re] of Object.entries(patterns)){let m=s.match(re);if(!m)continue
if(m[2]){let val=Number(m[1].replaceAll(' ','').replace(',','.'));if(Number.isFinite(val))o[k]=val*(m[2][0]==='T'?1000:1)}
else o[k]=m[1]}
return o}
function inspect(c){
let v=c.info||{},alerts=[],deadlines=[],found={},seen=new Set()
for(let [i,d] of c.docs.entries()){
if(!d.file)continue
if(d.hash&&seen.has(d.hash))alerts.push('Doublon exact · '+d.name)
if(d.hash)seen.add(d.hash)
let vals=d.values||{}
const A=require('./intelligence')
if(vals.client&&A.nameKey(vals.client)!==A.nameKey(c.client))alerts.push('Client à vérifier · '+d.name+' · '+vals.client)
if(vals.NIF&&v.nif&&vals.NIF!==v.nif)alerts.push('NIF différent · '+d.name)
if(d.warnings?.length)alerts.push(d.name+' · '+d.warnings.join(' · '))
if(+vals.net>+vals.brut)alerts.push('Poids net supérieur au brut · '+d.name)
if(c.type==='Import véhicule'){if(!/^(Facture|Carte grise)/.test(d.name)||!d.vin)continue;vals={VIN:d.vin}}
else if(!/^(Facture commerciale|Liste de colisage|Connaissement|Lettre de|Document de transport|Bordereau)/.test(d.name))continue
for(let [k,val] of Object.entries(vals))(found[k]??=[]).push([d.name,k==='client'?A.nameKey(val):String(val)])}
for(let [key,field] of Object.entries({NIF:'nif',conteneur:'container',Incoterm:'incoterm',brut:'gross',net:'net',colis:'packages'})){
if(v[field]){let val=v[field].toUpperCase().trim();if(key==='Incoterm')val=val.split(' ')[0];(found[key]??=[]).push(['Fiche',val])}}
for(let [k,rows] of Object.entries(found))if(new Set(rows.map(x=>x[1])).size>1)alerts.push('Écart '+k+' · '+rows.map(([n,x])=>n+' → '+x+(['brut','net'].includes(k)?' kg':'')).join(' / '))
if(+v.net>+v.gross&&v.gross)alerts.push('Fiche · poids net supérieur au brut')
if(v.etd&&v.eta&&v.etd>v.eta)alerts.push('Arrivée prévue avant le départ')
let inc=found.Incoterm?.map(x=>x[1])||[]
if(!c.mode.startsWith('Maritime')&&inc.some(x=>['CIF','FOB','FAS','CFR'].includes(x)))alerts.push('Incoterm maritime · vérifier le mode et le trajet contractuel')
if(inc.some(x=>['CIF','CIP'].includes(x))&&!v.policy&&!c.docs.some(d=>d.name.includes('assurance')&&d.file))alerts.push('Assurance à vérifier pour CIF ou CIP')
if(v.container&&!validContainer(v.container.toUpperCase()))alerts.push('Conteneur · format ou clé ISO 6346 à vérifier')
let today=new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Algiers'})
for(let [date,name] of [[!v.actual&&c.logistics!==logistics[4]&&v.eta,'Arrivée prévue'],[!v.returned&&v.deadline,'Fin de franchise'],[!v.returned&&v.returnDate,'Retour conteneur']]){
let n=(Date.parse(date)-Date.parse(today))/86400000
if(date&&n<=3&&c.step!==types[c.type].steps.length-1)deadlines.push(name+' · '+(n<0?'dépassée de '+(-n)+' j':n?'dans '+n+' j':'aujourd’hui'))}
return {alerts:[...new Set(alerts)],deadlines,status:c.done?'Validé':alerts.length?'Anomalie':c.docs.some(d=>!d.file)?'Incomplet':'À contrôler'}}
function validContainer(s){
if(!/^[A-Z]{3}[UJZ]\d{7}$/.test(s))return false
return [...s.slice(0,10)].reduce((a,ch,i)=>a+2**i*(isNaN(+ch)?'0123456789A_BCDEFGHIJK_LMNOPQRSTU_VWXYZ'.indexOf(ch):+ch),0)%11%10===+s[10]}
module.exports={docs,form,init,inspect,rules,extract}
