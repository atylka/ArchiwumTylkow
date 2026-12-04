(()=>{"use strict";
const $=id=>document.getElementById(id),config=window.TYLKA_SUPABASE_CONFIG||{};
const norm=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const categoryNames={births:"Births",deaths:"Deaths",marriages:"Marriages",immigration:"Immigration",photos:"Photographs",notes:"Sources"};
function yearOf(record){const match=[record.record_date,record.registration_date,record.title,record.description].join(" ").match(/(?:17|18|19|20)\d{2}/);return match?Number(match[0]):null;}
function parishName(record){const match=String(record.description||"").match(/^Parish:\s*([^\r\n]+)/im);if(!match)return "";const name=match[1].trim();if(!name)return "";if(/\b(civil registry|registry office|urzad stanu cywilnego|urząd stanu cywilnego|\bUSC\b|institution)\b/i.test(name))return "";return name;}
function isUnitedStatesRecord(record){const location=String(record.location||"");return /\\b(?:united states|united states of america|usa|u\\.s\\.a?\\.)\\b/i.test(location)||/\\b(?:Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming)\\b/i.test(location);}
function isPolishRecord(record){
 const location=String(record.location||"");
 const description=String(record.description||"");
 if(isUnitedStatesRecord(record))return false;
 const polishPlace=/(?:\bpoland\b|\bpolska\b|rzeczpospolita|ma[lł]opolsk|krak[oó]w|nowy s[aą]cz|tarn[oó]w|bochnia|brzesko|chrzan[oó]w|d[aą]browa tarnowska|gorlice|limanowa|miech[oó]w|my[sś]lenice|nowy targ|olkusz|o[sś]wi[eę]cim|proszowice|sucha beskidzka|wadowice|wieliczka|tatrza[nń]ski)/i.test(location);
 const polishRegister=/^Page (?:number|entry):\s*[^\r\n]+$/im.test(description);
 return polishPlace||polishRegister;
}
function renderDirectory(records){
 const query=norm($("directory-filter").value),map=new Map();
 records.forEach(record=>{
  if(!isPolishRecord(record))return;
  const name=parishName(record);if(!name)return;
  const key=norm(name);
  if(!map.has(key))map.set(key,{name,records:[],years:[],types:new Set()});
  const item=map.get(key);item.records.push(record);
  const year=yearOf(record);if(year)item.years.push(year);
  item.types.add(record.category);
 });
 const entries=[...map.values()].filter(item=>!query||norm(item.name).includes(query)).sort((a,b)=>a.name.localeCompare(b.name));
 const host=$("parish-directory-list"),count=$("parish-directory-count");
 host.replaceChildren();
 count.textContent=entries.length+" parishes";
 if(!entries.length){
  const p=document.createElement("p");p.className="empty-state";
  p.textContent=records.length?"No named Polish church parishes match this search.":"No records have been indexed yet.";
  host.append(p);return;
 }
 const wrap=document.createElement("div");wrap.className="parish-table-wrap";
 const table=document.createElement("table");table.className="parish-results-table";
 const thead=document.createElement("thead"),headRow=document.createElement("tr");
 ["Parish","Records","Year range","Record types"].forEach(label=>{const th=document.createElement("th");th.scope="col";th.textContent=label;headRow.append(th);});
 thead.append(headRow);table.append(thead);
 const tbody=document.createElement("tbody");
 entries.forEach(item=>{
  const row=document.createElement("tr");
  const nameCell=document.createElement("td"),link=document.createElement("a");
  link.href="search.html?parish="+encodeURIComponent(item.name)+"#record-search";
  link.textContent=item.name;nameCell.append(link);
  const recordCell=document.createElement("td");recordCell.className="parish-number";recordCell.textContent=String(item.records.length);
  const yearsCell=document.createElement("td");yearsCell.textContent=item.years.length?Math.min(...item.years)+"–"+Math.max(...item.years):"—";
  const typesCell=document.createElement("td");typesCell.textContent=[...item.types].map(type=>categoryNames[type]||type).join(", ")||"—";
  row.append(nameCell,recordCell,yearsCell,typesCell);tbody.append(row);
 });
 table.append(tbody);wrap.append(table);host.append(wrap);
}
$("directory-filter").addEventListener("input",()=>renderDirectory(window.tylkaDirectoryRecords||[]));
async function start(){
 const host=$("parish-directory-list"),count=$("parish-directory-count");
 try{
  if(!config.url||!config.anonKey||!window.supabase)throw new Error("The archive connection is not configured.");
  const client=window.tylkaSupabaseClient||(window.tylkaSupabaseClient=window.supabase.createClient(config.url,config.anonKey,{auth:{persistSession:true,autoRefreshToken:true}}));
  const all=[];
  for(let offset=0;;offset+=1000){
   const {data,error}=await client.from("archive_records").select("*").order("created_at",{ascending:false}).range(offset,offset+999);
   if(error)throw error;
   all.push(...(data||[]));
   if(!data||data.length<1000)break;
  }
  window.tylkaDirectoryRecords=all;
  renderDirectory(all);
 }catch(error){
  host.replaceChildren();
  const message=document.createElement("p");message.className="empty-state";
  message.textContent="The parish directory could not load records. "+(error?.message||"Please refresh and try again.");
  host.append(message);
  count.textContent="Unable to load";
  console.error("Parish directory load failed:",error);
 }
}
start();})();