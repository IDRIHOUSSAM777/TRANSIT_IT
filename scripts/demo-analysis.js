const PDF=require('pdfkit'),fs=require('fs')
const folder='Exemples/Analyse/'
fs.mkdirSync(folder,{recursive:true})
function sample(name,pages){
let doc=new PDF({size:'A4',autoFirstPage:false})
doc.pipe(fs.createWriteStream(folder+name+'.pdf'))
for(const [title,lines] of pages){
doc.addPage().fillColor('#163449').fontSize(12).text('DZ    /    TRANSIT                                       EXEMPLE FICTIF     •     07')
doc.moveDown(2).font('Helvetica-Bold').fontSize(26).text(title)
doc.moveDown().font('Helvetica').fontSize(14)
lines.forEach(line=>doc.text(line).moveDown(.55))
doc.fontSize(10).fillColor('#167764').text('Document de simulation sans valeur commerciale',72,730)}
doc.end()}
let client=['Client : Azur Transit','NIF : 123456789012345'],lot=['Colis : 50','Poids brut : 2 500 kg','Poids net : 2200 kg']
const invoice=['Facture commerciale',[...client,'Fournisseur : Orient Cartons','Facture : NE-427','Marchandise : cartons pliables','Origine : Chine','Incoterm : FOB','Montant : 12500 USD',...lot]]
const packing=['Packing list',[...client,'Colis : 50','Poids brut : 2.5 T','Poids net : 2200 kg']]
const bill=['Bill of Lading',[...client,'Port of loading : Shanghai','Port of discharge : Alger','B/L : AX-872','Packages : 48','Gross weight : 2800 KG']]
sample('01 - Lot de quatre pages',[invoice,['Annexe 1',['Conditions de livraison','Lot NE-427']],packing,bill])
sample('02 - Origine',[['Certificat d’origine',client]])
sample('03 - Banque',[['Domiciliation bancaire',client]])
sample('04 - BL rectifie',[[bill[0],[...bill[1].slice(0,5),...lot]]])
sample('05 - Autre client',[['Facture commerciale',['Client : Nour Emballages','NIF : 874563218765432',...lot]]])
