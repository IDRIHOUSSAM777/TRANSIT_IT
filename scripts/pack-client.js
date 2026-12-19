// Génère le pack de test client (depuis la racine du projet) : node scripts/pack-client.js
// Tous les noms, numéros et montants sont fictifs.
const PDF=require('pdfkit'),fs=require('fs'),path=require('path')
const {createCanvas}=require('@napi-rs/canvas')
const root='Exemples/Pack client/'
const ink='#0a1f3e',accent='#0268c8',muted='#6b7a86'

function out(file){fs.mkdirSync(path.dirname(root+file),{recursive:true});return root+file}

// Un PDF texte. pages = [{from, title, lines, table}]
function pdf(file,pages){
  const doc=new PDF({size:'A4',autoFirstPage:false,margin:56})
  doc.pipe(fs.createWriteStream(out(file)))
  for(const p of pages){
    doc.addPage()
    doc.fillColor(accent).font('Helvetica-Bold').fontSize(9).text('SPÉCIMEN  —  DOCUMENT FICTIF  —  SANS VALEUR',56,30,{align:'right'})
    doc.y=56
    // Titre en premier : il sert au classement automatique
    doc.fillColor(ink).font('Helvetica-Bold').fontSize(22).text(p.title,56)
    doc.moveDown(.5)
    if(p.from){doc.font('Helvetica').fontSize(10).fillColor(muted);p.from.forEach(l=>doc.text(l,56));doc.moveDown(.8)}
    doc.moveTo(56,doc.y).lineTo(539,doc.y).strokeColor('#c9d3da').stroke().moveDown(.8)
    doc.fillColor(ink).font('Helvetica').fontSize(12)
    for(const l of p.lines||[]){if(l==='')doc.moveDown(.4);else doc.text(l,56).moveDown(.35)}
    if(p.table)table(doc,p.table)
    doc.page.margins.bottom=0;doc.font('Helvetica').fontSize(8).fillColor(muted).text('Document généré pour la démonstration Transit. Aucune valeur commerciale, bancaire ou douanière.',56,790,{width:483,align:'center'})
  }
  doc.end()
}

// Tableau simple. Aucun libellé reconnu par le moteur dans les cellules.
function table(doc,{cols,rows}){
  doc.moveDown(.6)
  const x0=56,w=483,widths=cols.map(c=>c[1]*w)
  let y=doc.y
  const row=(cells,bold)=>{
    let x=x0
    doc.font(bold?'Helvetica-Bold':'Helvetica').fontSize(10).fillColor(ink)
    cells.forEach((c,i)=>{doc.text(String(c),x+4,y+5,{width:widths[i]-8,align:i?'right':'left',lineBreak:false});x+=widths[i]})
    doc.rect(x0,y,w,20).strokeColor('#c9d3da').stroke();y+=20}
  doc.rect(x0,y,w,20).fill('#eef3f1')
  row(cols.map(c=>c[0]),true)
  rows.forEach(r=>row(r))
  doc.y=y+10;doc.x=x0
}

// PDF image seule (scan) : déclenche l'OCR côté serveur
function scan(file,title,lines,{angle=-1.2,jpg}={}){
  const W=1240,H=1754,c=createCanvas(W,H),g=c.getContext('2d')
  g.fillStyle='#f4f1ea';g.fillRect(0,0,W,H)
  g.save();g.translate(W/2,H/2);g.rotate(angle*Math.PI/180);g.translate(-W/2,-H/2)
  g.fillStyle='#fffdf8';g.fillRect(40,30,W-80,H-60)
  g.fillStyle='#222';g.font='bold 30px Helvetica';g.fillText('SPECIMEN - DOCUMENT FICTIF',110,110)
  g.font='bold 60px Helvetica';g.fillText(title,110,210)
  g.font='38px Helvetica';let y=310
  for(const l of lines){if(l)g.fillText(l,110,y);y+=l?62:30}
  g.restore()
  // grain de scan
  const img=g.getImageData(0,0,W,H)
  for(let i=0;i<img.data.length;i+=4){const n=(Math.random()-.5)*28;img.data[i]+=n;img.data[i+1]+=n;img.data[i+2]+=n}
  g.putImageData(img,0,0)
  const buf=c.toBuffer('image/jpeg',72)
  if(jpg){fs.mkdirSync(path.dirname(root+jpg),{recursive:true});fs.writeFileSync(root+jpg,buf)}
  if(file){
    const doc=new PDF({size:'A4',margin:0})
    doc.pipe(fs.createWriteStream(out(file)))
    doc.image(buf,0,0,{width:595.28,height:841.89});doc.end()}
}

/* ───────────── A · Import maritime FCL — dossier sans écart ───────────── */
{
  const d='A - Hodna Froid (import maritime, sans écart)/'
  const cl=['Client : Hodna Froid SARL','NIF : 001534098276413']
  const sup=['Ningbo Coolline Appliances Co., Ltd (fictif)','88 Harbour Road, Beilun, Ningbo, Chine']
  const lot=['Colis : 120','Poids brut : 8 640 kg','Poids net : 7 920 kg']
  pdf(d+'1 - Facture commerciale.pdf',[{title:'Facture commerciale',from:sup,lines:[...cl,'Facture : HF-2026-118','Fournisseur : Ningbo Coolline Appliances','Marchandise : Réfrigérateurs combinés 300 L','Origine : Chine','Incoterm : CFR Alger','Conteneur : TDZU4815161',...lot,'Montant : 48 600,00 USD'],
    table:{cols:[['Désignation',.46],['Unités',.14],['Prix unitaire USD',.2],['Sous-total USD',.2]],rows:[['Réfrigérateur combiné 300 L blanc','80','400,00','32 000,00'],['Réfrigérateur combiné 300 L inox','40','415,00','16 600,00']]}}])
  pdf(d+'2 - Liste de colisage.pdf',[{title:'Liste de colisage',from:sup,lines:[...cl,'Facture : HF-2026-118','Conteneur : TDZU4815161',...lot],
    table:{cols:[['Référence',.4],['Unités',.2],['Poids unitaire',.2],['Volume m³',.2]],rows:[['RC300-BL','80','72 kg','0,55'],['RC300-IX','40','72 kg','0,55']]}}])
  pdf(d+'3 - Connaissement.pdf',[{title:'Bill of Lading',from:['Méditerranée Ocean Lines (fictif)','Agence Ningbo'],lines:['Shipper : Ningbo Coolline Appliances','Consignee : Hodna Froid SARL','NIF : 001534098276413','B/L : MOL-NGB-55821','Port of loading : Ningbo','Port of discharge : Alger','Container : TDZU4815161','Seal : SL-772204','Packages : 120','Gross weight : 8640 KG','Incoterm : CFR']}])
  pdf(d+'4 - Certificat d’origine.pdf',[{title:'Certificat d’origine',from:['Chambre de commerce de Ningbo (fictive)'],lines:[...cl,'Fournisseur : Ningbo Coolline Appliances','Marchandise : Réfrigérateurs combinés 300 L','Origine : Chine','Facture : HF-2026-118']}])
  pdf(d+'5 - Domiciliation bancaire.pdf',[{title:'Attestation de domiciliation bancaire',from:['Banque du Littoral (fictive)','Agence Bab Ezzouar'],lines:[...cl,'Référence domiciliation : 16-0412-2026-000873','Facture : HF-2026-118','Montant : 48 600,00 USD','Mode de paiement : remise documentaire']}])
}

/* ───────────── B · Import aérien — écart de poids + scan OCR ───────────── */
{
  const d='B - Sétifis Médical (import aérien, écart de poids)/'
  const cl=['Client : Sétifis Médical EURL','NIF : 002719305518642']
  const sup=['Rhein MedTech GmbH (fictif)','Industriestraße 12, Mannheim, Allemagne']
  const lot=['Colis : 14','Poids brut : 412 kg','Poids net : 356 kg']
  // Facture fournie en scan : lue par OCR
  scan(d+'1 - Facture commerciale (scan).pdf','Facture commerciale',[...cl,'Facture : RMT-90311','Fournisseur : Rhein MedTech GmbH','Marchandise : Moniteurs patient','Origine : Allemagne','Incoterm : CPT Alger',...lot,'Montant : 36 400,00 EUR'])
  pdf(d+'2 - Liste de colisage.pdf',[{title:'Packing list',from:sup,lines:[...cl,'Facture : RMT-90311',...lot],
    table:{cols:[['Référence',.4],['Unités',.2],['Poids unitaire',.2],['Dimensions',.2]],rows:[['PM-7 moniteur','12','28 kg','60x50x40'],['Accessoires PM-7','2','10 kg','40x30x30']]}}])
  const awb=w=>({title:'Air Waybill',from:['Atlas Air Cargo (fictif)','Frankfurt Cargo City'],lines:['Shipper : Rhein MedTech GmbH','Consignee : Sétifis Médical EURL','AWB : 999-48213375','Depart : Frankfurt','Arrivee : Alger','Packages : 14','Gross weight : '+w+' KG','Incoterm : CPT']})
  pdf(d+'3 - LTA avec écart.pdf',[awb(462)])
  pdf(d+'4 - LTA corrigée.pdf',[awb(412)])
  pdf(d+'5 - Certificat de conformité.pdf',[{title:'Certificat de conformité CE',from:sup,lines:[...cl,'Marchandise : Moniteurs patient PM-7','Origine : Allemagne','Organisme notifié : NB-0000 (fictif)']}])
  pdf(d+'6 - Autorisation sectorielle.pdf',[{title:'Autorisation sectorielle',from:['Administration sanitaire (fictive)'],lines:[...cl,'Marchandise : Moniteurs patient PM-7','Décision : AS-2026-0457','Validité : 31/12/2027']}])
  pdf(d+'7 - Domiciliation bancaire.pdf',[{title:'Attestation de domiciliation bancaire',from:['Banque des Hauts Plateaux (fictive)','Agence Sétif centre'],lines:[...cl,'Référence domiciliation : 19-0208-2026-000144','Facture : RMT-90311','Montant : 36 400,00 EUR']}])
}

/* ───────────── C · Export dattes — écart de colis ───────────── */
{
  const d='C - Oasis Ziban (export maritime, écart de colis)/'
  const cl=['NIF : 000707412290385']
  const from=['Oasis Ziban SPA (fictif)','Zone d’activités, Biskra, Algérie']
  const buyer='Livré à : Provence Fruits Secs SAS'
  pdf(d+'1 - Facture commerciale.pdf',[{title:'Facture commerciale',from,lines:[buyer,...cl,'Facture : OZ-EXP-2026-031','Marchandise : Dattes Deglet Nour en barquettes','Origine : Algérie','Destination : France','Incoterm : FOB Oran','Colis : 1680','Poids brut : 9 240 kg','Poids net : 8 400 kg','Montant : 29 400,00 EUR']}])
  pdf(d+'2 - Liste de colisage.pdf',[{title:'Liste de colisage',from,lines:[buyer,...cl,'Facture : OZ-EXP-2026-031','Colis : 1600','Poids brut : 9 240 kg','Poids net : 8 400 kg'],
    table:{cols:[['Palette',.4],['Unités',.2],['Poids',.2],['Lot',.2]],rows:[['P01 à P10','800','4 620 kg','L-2611'],['P11 à P20','800','4 620 kg','L-2612']]}}])
  pdf(d+'3 - Certificat d’origine CACI.pdf',[{title:'Certificat d’origine',from:['Chambre algérienne de commerce (spécimen)'],lines:['Exportateur : Oasis Ziban SPA',...cl,'Marchandise : Dattes Deglet Nour','Origine : Algérie','Destination : France']}])
  pdf(d+'4 - Certificat phytosanitaire.pdf',[{title:'Certificat phytosanitaire',from:['Service phytosanitaire (spécimen)'],lines:['Exportateur : Oasis Ziban SPA','Marchandise : Dattes Deglet Nour','Origine : Algérie','Destination : France','Lots : L-2611 / L-2612']}])
  pdf(d+'5 - Connaissement.pdf',[{title:'Bill of Lading',from:['Méditerranée Ocean Lines (fictif)','Agence Oran'],lines:['Shipper : Oasis Ziban SPA','Receiver : Provence Fruits Secs SAS','B/L : MOL-ORN-10392','Port of loading : Oran','Port of discharge : Marseille','Container : TDZU2087431','Packages : 1680','Gross weight : 9240 KG','Incoterm : FOB']}])
}

/* ───────────── D · Véhicule conduit — VIN concordants ───────────── */
{
  const d='D - Yacine Haddad (import véhicule)/'
  const vin='VF1RJA00X68123457',who='Client : Yacine Haddad'
  pdf(d+'1 - Facture d’achat.pdf',[{title:'Facture',from:['Garage du Rhône Occasions (fictif)','Lyon, France'],lines:[who,'Facture : GRO-2026-7781','Véhicule : Renault Clio V 1.0 TCe 2023','Kilométrage : 18 450 km','VIN : '+vin,'Montant : 14 900,00 EUR']}])
  pdf(d+'2 - Carte grise étrangère.pdf',[{title:'Certificat d’immatriculation',from:['Spécimen — modèle simplifié'],lines:['Titulaire : Yacine Haddad','Immatriculation : XX-000-XX','Véhicule : Renault Clio V','Première mise en circulation : 14/03/2023','VIN : '+vin]}])
  pdf(d+'3 - Pièce d’identité.pdf',[{title:'Pièce d’identité',from:['Spécimen'],lines:['Nom : Haddad','Prénom : Yacine','Numéro : 000000000 (spécimen)']}])
  pdf(d+'4 - Certificat de résidence.pdf',[{title:'Certificat de résidence',from:['Commune fictive'],lines:['Nom : Yacine Haddad','Adresse : 12 rue des Oliviers, Tizi Ouzou (fictif)']}])
  pdf(d+'5 - Bon fonctionnement.pdf',[{title:'Justificatif de bon fonctionnement',from:['Centre de contrôle technique (fictif)','Lyon, France'],lines:['Véhicule : Renault Clio V','VIN : '+vin,'Date du contrôle : 02/12/2026','Résultat : favorable']}])
  pdf(d+'6 - Rapport d’expertise.pdf',[{title:'Rapport d’expertise de conformité',from:['Cabinet d’expertise agréé (fictif)'],lines:['Véhicule : Renault Clio V','VIN : '+vin,'Conclusion : conforme']}])
}

/* ───────────── E · Lot multi-pièces + photo téléphone ───────────── */
{
  const d='E - Lots et photos/'
  const cl=['Client : Hodna Froid SARL','NIF : 001534098276413']
  // Le même dossier A dans un seul PDF : l’analyse doit proposer le découpage en pièces
  pdf(d+'Lot Hodna Froid - 4 pièces en un PDF.pdf',[
    {title:'Facture commerciale',lines:[...cl,'Facture : HF-2026-118','Incoterm : CFR Alger','Colis : 120','Poids brut : 8 640 kg','Poids net : 7 920 kg','Montant : 48 600,00 USD']},
    {title:'Liste de colisage',lines:[...cl,'Colis : 120','Poids brut : 8.64 T','Poids net : 7 920 kg']},
    {title:'Certificat d’origine',lines:[...cl,'Origine : Chine']},
    {title:'Attestation de domiciliation bancaire',lines:[...cl,'Référence domiciliation : 16-0412-2026-000873']}])
  // Photo prise au téléphone, pour le dépôt mobile
  scan(null,'Liste de colisage',['Client : Sétifis Médical EURL','Colis : 14','Poids brut : 412 kg','Poids net : 356 kg'],{angle:2.5,jpg:d+'Photo téléphone - colisage.jpg'})
}

/* ───────────── Guide de test ───────────── */
{
  const doc=new PDF({size:'A4',margin:56})
  doc.pipe(fs.createWriteStream(out('00 - Guide de test.pdf')))
  const h=t=>doc.moveDown(.8).font('Helvetica-Bold').fontSize(14).fillColor(accent).text(t).moveDown(.3).font('Helvetica').fontSize(10.5).fillColor(ink)
  const li=t=>doc.text('•  '+t,{indent:0,paragraphGap:3})
  doc.font('Helvetica-Bold').fontSize(24).fillColor(ink).text('Transit — Guide de test')
  doc.font('Helvetica').fontSize(11).fillColor(muted).text('Version de démonstration. Tous les documents de ce pack sont fictifs.').moveDown()
  h('Avant de commencer')
  li('Ouvrez le lien de démonstration communiqué et saisissez le code bureau.')
  li('N’utilisez jamais de vraies pièces clients : la démo n’est pas faite pour des données réelles.')
  li('Le serveur de test se met en veille après 15 minutes sans activité. Le premier chargement peut prendre environ une minute.')
  li('Les dossiers créés peuvent être effacés à chaque redémarrage. Faites chaque scénario en une seule séance.')
  h('Scénario A — Hodna Froid : import maritime sans écart (5 min)')
  li('Tableau de bord → Analyse intelligente. Sélectionnez les 5 PDF du dossier A ensemble.')
  li('Vérifiez le type proposé pour chaque pièce, le client Hodna Froid SARL et le port Alger, puis classez.')
  li('Résultat attendu : colis 120, poids brut 8 640 kg, conteneur TDZU4815161 identiques partout. Aucun écart.')
  h('Scénario B — Sétifis Médical : import aérien, scan et écart de poids (7 min)')
  li('Créez un dossier Import marchandises, transport Aérien, catégorie Dispositifs médicaux.')
  li('Importez la facture scannée : le texte est lu par OCR (patientez quelques secondes). Contrôlez la lecture.')
  li('Importez la liste de colisage puis « LTA avec écart » : l’application signale 412 kg contre 462 kg.')
  li('Remplacez la LTA par « LTA corrigée » : l’écart disparaît. Ajoutez les autres pièces et validez.')
  h('Scénario C — Oasis Ziban : export, écart de colis (5 min)')
  li('Analyse intelligente avec les 5 PDF du dossier C. Saisissez le client Oasis Ziban SPA, type Export, port Oran.')
  li('Résultat attendu : écart de colis (facture et B/L 1 680, colisage 1 600). Demandez une correction au client.')
  h('Scénario D — Yacine Haddad : véhicule conduit (5 min)')
  li('Créez un Import véhicule, mode Véhicule conduit. Aucun connaissement n’est demandé.')
  li('Créez un lien de dépôt, ouvrez-le sur un téléphone et déposez les pièces 1 à 5. Ajoutez l’expertise depuis le bureau.')
  li('Le VIN VF1RJA00X68123457 est identique sur la facture et la carte grise : aucune alerte. Validez puis exportez le ZIP.')
  h('Scénario E — Lot unique et photo')
  li('« Lot Hodna Froid » contient 4 pièces dans un PDF : l’analyse propose le découpage, avec un poids en tonnes (8.64 T = 8 640 kg).')
  li('« Photo téléphone - colisage.jpg » sert à tester le dépôt d’une photo, avec le recadrage et la compression.')
  h('Vos retours')
  li('Pour chaque scénario, notez ce qui est clair, ce qui manque et les pièces ou étapes propres à votre bureau.')
  li('Indiquez les documents que vous recevez le plus souvent mal remplis : ce sont les contrôles à prioriser.')
  doc.end()
}
console.log('Pack généré dans '+root)
