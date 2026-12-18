const modes={'Maritime · FCL':'Connaissement (B/L)','Maritime · LCL':'Connaissement (B/L)','Aérien':'Lettre de transport aérien (LTA / AWB)','Routier':'Lettre de voiture (CMR si applicable)','Véhicule conduit':null}
const commercial=Object.keys(modes).slice(0,4)
const types={
'Import marchandises':{modes:commercial,steps:['Domiciliation bancaire','Commande et pro forma','Crédit ou remise documentaire','Réception des pièces d’expédition','Dédouanement','Règlement des droits et taxes'],client:['Facture commerciale','Liste de colisage','Certificat d’origine','Justificatif de domiciliation bancaire'],options:['Justificatif du règlement documentaire','Homologation produit','Facture pro forma','Licence d’importation','Certificat de conformité','Certificat sanitaire ou phytosanitaire']},
'Export':{modes:commercial,steps:['Préparation de la facture','Origine et CACI','Autorisations au guichet unique','Déclaration D15','Transport et expédition'],client:['Facture commerciale','Liste de colisage','Certificat d’origine CACI'],options:['Justificatif de domiciliation bancaire','Autorisation d’exportation','Certificat technique','Certificat sanitaire ou phytosanitaire'],office:['Déclaration douanière D15']},
'Import véhicule':{modes:['Véhicule conduit',...commercial],steps:['Identité et résidence','Propriété et immatriculation','État et expertise','Dédouanement'],client:['Facture d’achat ou contrat de vente','Carte grise étrangère ou équivalent','Pièce d’identité ou carte de résident','Certificat de résidence','Justificatif de bon fonctionnement de moins de 3 mois'],office:['Rapport d’expertise de conformité'],options:[]}}
function checklist(type,mode,options=[]){
const t=types[type]
return [...t.client,...t.options.filter(x=>options.includes(x))].map(name=>({name})).concat([...(t.office||[]),modes[mode]].filter(Boolean).map(name=>({name,office:true})))}
function fields(type){
if(type==='Import véhicule')return {}
const imp=type==='Import marchandises'
return {
structure:['Forme de l’opérateur','Société locale','Bureau de liaison','Succursale','Filiale','Autre'],
rc:['Registre du commerce'],cnrc:['Code activité CNRC'],nif:['NIF'],bank:['Banque domiciliataire'],ref:['Référence de domiciliation'],
...(imp?{usage:['Destination des biens','Revente en l’état','Production','Usage propre','Autre'],payment:['Paiement','Lettre de crédit','Remise documentaire','Autre']}:{caci:['Référence carte exportateur CACI'],permit:['Autorisation du guichet unique'],d15:['Référence D15']}),
product:['Marchandise'],origin:['Pays d’origine'],dest:['Pays de destination'],code:['Position tarifaire DZ (10 chiffres)'],incoterm:['Incoterm et lieu convenu'],value:['Valeur facturée et devise'],compliance:['Conformité produit','À examiner','Pièces demandées','Vérifiée par le bureau','Non applicable'],
...(imp?{duty:['Droits de douane (DA)'],vat:['TVA (DA)'],other:['DAPS et autres taxes (DA)']}:{})
}}
module.exports={types,checklist,fields}
