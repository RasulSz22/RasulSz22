import {writeFileSync} from "node:fs";
const headers = process.env.GH_TOKEN ? {Authorization:"Bearer "+process.env.GH_TOKEN} : {};
async function get(path) {
  const res=await fetch("https://api.github.com/"+path,{headers});
  if(!res.ok) throw Error(path+" "+res.status);
  return res.json();
}
const user=await get("users/RasulSz22");
const repos=[];
for(let page=1;;page++){
  const batch=await get("users/RasulSz22/repos?type=owner&per_page=100&page="+page);
  repos.push(...batch.filter(r=>!r.private&&!r.fork&&r.name.toLowerCase()!=="rasulsz22"));
  if(batch.length<100)break;
}
const counts=new Map();
for(const repo of repos){
  const data=await get("repos/"+repo.full_name+"/languages");
  for(const [lang,size] of Object.entries(data))counts.set(lang,(counts.get(lang)||0)+size);
}
const total=[...counts.values()].reduce((a,b)=>a+b,0);
if(!total)throw Error("No language data");
const sorted=[...counts].sort((a,b)=>b[1]-a[1]);
const parts=sorted.length>4?[...sorted.slice(0,3),["Other",sorted.slice(3).reduce((s,x)=>s+x[1],0)]]:sorted;
const colors=["#ffb487","#f5e5cf","#cb8c74","#998a82"];
function text(x,y,v,size=16,color="#f5f1e9",align="start"){
  return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+align+'">'+String(v).replaceAll("&","&amp;").replaceAll("<","&lt;")+'</text>';
}
function save(name,title,content){
  writeFileSync("assets/"+name+".svg",'<svg xmlns="http://www.w3.org/2000/svg" width="440" height="230" viewBox="0 0 440 230" font-family="Arial, sans-serif"><rect width="440" height="230" rx="18" fill="#141413"/><g font-family="Georgia,serif">'+text(26,43,title,26,"#ffb487")+'</g>'+content+'</svg>\n');
}
const stats=[["Public repositories",user.public_repos],["Followers",user.followers],["Stars received",repos.reduce((s,r)=>s+r.stargazers_count,0)],["Languages",counts.size]];
save("stats","GitHub overview",stats.map(([label,num],i)=>{
  const x=26+202*(i%2),y=103+78*Math.floor(i/2);
  return text(x,y,num,34)+text(x,y+24,label,16,"#c8c2bb");
}).join(""));
let offset=26;
save("languages","Most used languages",parts.map(([lang,bytes],i)=>{
  const w=388*bytes/total,x=26+(i%2)*200,y=121+36*Math.floor(i/2);
  const bar='<rect x="'+offset+'" y="68" height="14" width="'+w+'" fill="'+colors[i]+'"/>';
  offset+=w;
  return bar+text(x,y,"●",16,colors[i])+text(x+20,y,lang)+text(x+181,y,(100*bytes/total).toFixed(1)+"%",16,"#ffb487","end");
}).join("")+text(26,205,"By code size in original public projects",14,"#b6b4ae"));
console.log(stats,parts);
