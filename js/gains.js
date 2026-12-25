// Modèle de simulation des recettes publiques (montants en FCFA par an)
const TAUX={cnssPat:.18,cnssSal:.05,cnamPat:.041,cnamSal:.02,cfp:.005,tcts:.05,seuil:150000,plafCnss:1500000,plafCnam:2500000};
const BAR=[[1500000,0,0],[1920000,.05,75000],[2700000,.10,171000],[3600000,.15,306000],[5160000,.20,486000],[7500000,.25,744000],[11000000,.30,1119000],[Infinity,.35,1669000]];
function irpp(brutAn,parts){ const q=(brutAn-Math.min(brutAn*.2,10000000))/parts; const [,t,d]=BAR.find(b=>q<=b[0]); return Math.max(0,q*t-d)*parts; }
function simuler({emplois=1000,salaire=600000,parts=2,frais=.10,cout=.70,reverse=.50}={}){ const an=salaire*12, T=TAUX;
  const bc=Math.min(salaire,T.plafCnss)*12, bm=Math.min(salaire,T.plafCnam)*12;
  const u={cnss:bc*(T.cnssPat+T.cnssSal),cnam:bm*(T.cnamPat+T.cnamSal),irpp:irpp(an,parts),tcts:Math.max(0,salaire-T.seuil)*12*T.tcts,cfp:an*T.cfp};
  const coutTotal=an+bc*T.cnssPat+bm*T.cnamPat+an*T.cfp; u.part=coutTotal*frais*(1-cout)*reverse;
  const r={}; for(const k in u) r[k]=u[k]*emplois; r.social=r.cnss+r.cnam; r.budget=r.irpp+r.tcts+r.cfp+r.part; r.total=r.social+r.budget; r.masse=an*emplois; return r; }
if(typeof window!=='undefined') window.Gains={simuler,irpp,TAUX,BAR};
