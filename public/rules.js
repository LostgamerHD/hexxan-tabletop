export const FORMAT={main:50,sealed:7,soul:6,duplicates:4};
export const FAMILIES=['Unit','Spell','Soul','Commander','Sealed Unit','Sealed Ritual','Equipment','World Order'];
export const sectionFor=c=>c.family==='Commander'?'commander':c.family==='Soul'?'soul':c.family.startsWith('Sealed')?'sealed':'main';
export function validateDeck(d,catalog,strict=true){
 const cards=new Map(catalog.map(c=>[c.id,c])),errors=[],counts={main:0,soul:0,sealed:0,commander:0};
 if(!d||!d.sections||typeof d.sections!=='object')return {ok:false,errors:['Invalid deck'],counts};
 let commander=null;
 for(const sec of Object.keys(counts)){
 const entries=d.sections[sec]||[];
 if(!Array.isArray(entries)){errors.push('Invalid '+sec);continue}
 const seen=new Set();
 for(const entry of entries){
 const c=cards.get(entry.id),n=entry.count;
 if(!c||!Number.isInteger(n)||n<1||n>50||seen.has(entry.id)){errors.push('Invalid or duplicate entry in '+sec);continue}
 seen.add(entry.id);counts[sec]+=n;
 if(sectionFor(c)!==sec)errors.push(c.front.name+' belongs in '+sectionFor(c));
 if(n>(sec==='main'?4:1))errors.push(c.front.name+': maximum '+(sec==='main'?4:1)+' copies');
 if(sec==='commander')commander=c;
 }
 }
 if(counts.commander!==1)errors.push('Choose exactly one Commander.');
 if(strict&&counts.main!==50)errors.push('Main Deck must have exactly 50 cards.');
 if(counts.main>50)errors.push('Main Deck exceeds 50.');
 if(strict&&counts.soul!==6)errors.push('Soul Deck must have exactly 6 distinct cards.');
 if(counts.soul>6)errors.push('Soul Deck exceeds 6.');
 if(counts.sealed>7)errors.push('Sealed Deck exceeds 7.');
 if(commander){const allowed=new Set(['neutral',String(commander.front.affinity||'neutral').toLowerCase(),...(commander.allowedAffinities||[]).map(x=>String(x).toLowerCase())]);
 for(const sec of ['main','soul','sealed'])for(const e of Array.isArray(d.sections[sec])?d.sections[sec]:[]){const c=cards.get(e.id);if(c&&!allowed.has(String(c.front.affinity||'neutral').toLowerCase()))errors.push(c.front.name+' affinity not permitted by '+commander.front.name)}}
 return {ok:!errors.length,errors:[...new Set(errors)],counts};
}
const headers={commander:'Commander',main:'Main Deck',soul:'Soul Deck',sealed:'Sealed Deck'};
export function formatDeck(d,catalog){const m=new Map(catalog.map(c=>[c.id,c]));return ['# '+(d.name||'Untitled deck'),...Object.entries(headers).flatMap(([sec,h])=>['','['+h+']',...(d.sections[sec]||[]).map(e=>e.count+'x '+(m.get(e.id)?.front.name||e.id))])].join('\n')}
export function parseDeck(text,catalog){let name='Imported deck',section=null,sections={commander:[],main:[],soul:[],sealed:[]},errors=[];const map=new Map();for(const c of catalog){const n=c.front.name.trim().toLowerCase();if(!map.has(n))map.set(n,[]);map.get(n).push(c)}
 for(let [i,line] of String(text).split(/\r?\n/).entries()){line=line.trim();if(!line)continue;if(line.startsWith('#')){if(i===0)name=line.slice(1).trim()||name;continue}let h=line.match(/^\[([^\]]+)\]$/);if(h){let key=Object.keys(headers).find(k=>headers[k].toLowerCase()===h[1].toLowerCase()||k===h[1].toLowerCase());if(!key)errors.push('Unknown section at line '+(i+1));section=key||null;continue}let m=line.match(/^(\d+)\s*[x×]\s+(.+)$/i);if(!m){errors.push('Expected “1x Card Name” at line '+(i+1));continue}let matches=map.get(m[2].trim().toLowerCase())||[];if(matches.length!==1){errors.push((matches.length?'Ambiguous':'Unknown')+' card: '+m[2]);continue}let c=matches[0],n=Number(m[1]),sec=section||sectionFor(c);if(n<1||n>50){errors.push('Invalid quantity at line '+(i+1));continue}let existing=sections[sec].find(e=>e.id===c.id);if(existing)existing.count+=n;else sections[sec].push({id:c.id,count:n})}
 return {deck:{name,sections},errors};
}
export function emptyDeck(name='Untitled deck'){return {name,sections:{commander:[],main:[],soul:[],sealed:[]}}}
