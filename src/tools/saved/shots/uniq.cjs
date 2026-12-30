const fs=require('fs'),c=require('crypto'); const [,,out,...ds]=process.argv; fs.mkdirSync(out); const seen=new Set(); let n=0,all=0;
for(const d of ds) for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.f'))){ all++; const b=f.slice(0,-2), t=['v','f','a'].map(e=>fs.readFileSync(`${d}/${b}.${e}`)); const h=c.createHash('sha1').update(t[0]).update(t[1]).digest('hex'); if(seen.has(h)) continue; seen.add(h); const k=String(n++).padStart(3,'0'); ['v','f','a'].forEach((e,i)=>fs.writeFileSync(`${out}/${k}.${e}`,t[i])); }
console.log('different',n,'of',all);
