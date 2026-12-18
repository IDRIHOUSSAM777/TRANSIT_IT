const PDF=require('pdfkit'),fs=require('fs')
;['Facture','Carte grise - erreur','Carte grise - correction','Connaissement'].forEach((name,i)=>{
const p=new PDF({size:'A4'})
p.pipe(fs.createWriteStream('Exemples/'+name+'.pdf'))
p.fillColor('#145849').fontSize(15).text('ATLAS AUTO   /   DOCUMENT FICTIF').moveDown(2).fontSize(30).text(['Facture commerciale','Carte grise','Carte grise','Connaissement'][i]).moveDown().fontSize(17).fillColor('#12314b').text('Référence   DZ-2403').moveDown().text('Véhicule   Volkswagen Golf   2023').moveDown().text('Port   Alger').moveDown().font('Courier-Bold').fontSize(20).text('VIN   WVWZZZ1KZPW12345'+(i===1?'8':'6')).end()
})
;['Identité','Résidence','Bon fonctionnement','Expertise'].forEach(name=>{
const p=new PDF()
p.pipe(fs.createWriteStream('Exemples/'+name+'.pdf'))
p.fontSize(16).text('TRANSIT DZ   /   EXEMPLE FICTIF   /   SANS VALEUR').moveDown(2).fontSize(24).text(name).moveDown().fontSize(16).text('Dossier de démonstration DZ-2403').end()
})
fs.mkdirSync('Exemples/Maritime',{recursive:true})
;['Facture commerciale','Liste de colisage','BL avec écarts','BL corrigé','Origine','Domiciliation'].forEach((name,i)=>{
const p=new PDF()
p.pipe(fs.createWriteStream('Exemples/Maritime/'+name+'.pdf'))
p.fillColor('#00765e').fontSize(13).text('NOUR EMBALLAGES   /   SIMULATION   /   SANS VALEUR').moveDown(2).fillColor('#173346').fontSize(25).text(i===2||i===3?'Connaissement maritime':name).moveDown().fontSize(16).text('NE-427    Shanghai  /  Béjaïa').moveDown().text('Cartons pliables')
if(i<4)p.moveDown().text('Colis : '+(i===2?48:50)).text('Poids brut : '+(i===2?2800:2500)+' kg').text('Poids net : 2200 kg').text('Incoterm : FOB Shanghai')
p.end()})
