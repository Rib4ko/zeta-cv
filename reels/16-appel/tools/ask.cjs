// One real answer of the app's AI for Omar, kept in answer.json so the film can be rebuilt without asking again.
const fs=require("fs"),path=require("path");const d=__dirname;
const photo="data:image/png;base64,"+fs.readFileSync(path.join(d,"../../_shared/cv/photo-omar.png")).toString("base64");
const doc={language:"fr",direction:"ltr",basics:{name:"Omar Berrada",headline:"Recherche emploi",location:"Casablanca",phone:"+212 6 00 00 00 00",email:"omar@example.com",links:[],photoDataUrl:""},
summary:"Personne motivée et dynamique, je cherche un poste dans votre entreprise.",
experience:[{id:"e0",role:"Agent polyvalent",company:"Atlas Services",location:"Casablanca",period:"2023 – 2026",bullets:["J’accueille les clients et je réponds au téléphone","Je note les réservations et les rendez-vous sur Excel","Je règle les réclamations","J’encaisse et je fais les factures"]},
{id:"e1",role:"Employé d’accueil",company:"Résidence Al Manar",location:"Mohammedia",period:"2021 – 2023",bullets:["Accueil des arrivées et remise des clés","J’explique la résidence aux visiteurs étrangers en anglais"]}],
projects:[],education:[{id:"d0",degree:"Licence en économie et gestion",school:"Université Hassan II",location:"Casablanca",period:"2018 – 2021",details:""}],
skills:[{group:"Divers",items:["Word","Excel","Motivé","Ponctuel"]}],languages:["Arabe (langue maternelle)","Français (courant)","Anglais (courant)"],certifications:[],targetKeywordsMatched:[],aiChanges:[]};
const offer="Réceptionniste (H/F)\nHôtel Corniche · Casablanca\n\nVous accueillez les clients en français et en anglais, gérez les réservations, les arrivées et les départs, répondez au téléphone, traitez les réclamations et tenez la caisse. Maîtrise d’Excel. Bac+2 minimum.";
module.exports={doc,offer,photo};
if(require.main===module)(async()=>{const r=await fetch("http://127.0.0.1:3000/api/tailor",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({task:"improve",doc,jobDescription:offer,language:"fr",level:process.argv[2]?+process.argv[2]:5})});const t=await r.text();console.log(r.status);fs.writeFileSync(path.join(d,"answer.json"),r.ok?JSON.stringify(JSON.parse(t),null,1):t);console.log(t.slice(0,6000))})();
