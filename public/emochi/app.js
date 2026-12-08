const $ = (s) => document.querySelector(s);
const state = { girls: [], filter: "all", selected: null, allCursor: 0 };
const normalize = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9-]/g,"");
const messages = $("#messages");
function addMessage({speaker="Emochi", text, kind="bot", emoji="✿"}) {
  const row = document.createElement("div"); row.className = "message " + (kind === "user" ? "user" : "");
  const avatar = document.createElement("div"); avatar.className = "message-avatar"; avatar.textContent = kind === "user" ? "🙂" : emoji;
  const bubble = document.createElement("div"); bubble.className = "bubble";
  if (kind !== "user") { const label = document.createElement("div"); label.className = "speaker"; label.textContent = speaker; bubble.append(label); }
  const p = document.createElement("p"); p.textContent = text; bubble.append(p); row.append(avatar,bubble); messages.append(row); messages.scrollTop = messages.scrollHeight;
}
function setProfile(g) {
  state.selected = g; renderList();
  const panel = $("#profile-panel"); panel.innerHTML = "";
  const card = document.createElement("div"); card.className = "profile-card";
  const icon = document.createElement("div"); icon.className = "profile-icon"; icon.style.background = `color-mix(in srgb,${g.color || "#b7a4ff"} 25%,#282238)`; icon.textContent = g.emoji || "✿";
  const title = document.createElement("h2"); title.textContent = g.name;
  const id = document.createElement("div"); id.className = "profile-id"; id.textContent = g.id;
  const tags = document.createElement("div"); tags.innerHTML = "";
  [g.group,g.species].filter(Boolean).forEach(t=>{const x=document.createElement("span");x.className="tag";x.textContent=t;tags.append(x)});
  card.append(icon,title,id,tags);
  const sections = [["PERSONALIDAD",g.personality || "Sin información registrada."],["DESCRIPCIÓN",g.description || "Todavía no hay una biografía detallada en el catálogo."],["AMISTADES",Array.isArray(g.friendships)&&g.friendships.length?g.friendships.join(", "):"El catálogo todavía no registra amistades oficiales."],["PRESENTE",g.presentDay?"Vive actualmente en Lumina.":"Dato no especificado."]];
  sections.forEach(([heading,body])=>{const sec=document.createElement("section");sec.className="profile-section";const h=document.createElement("h3");h.textContent=heading;const p=document.createElement("p");p.textContent=body;sec.append(h,p);card.append(sec)});
  const actions=document.createElement("div");actions.className="profile-actions";
  const talk=document.createElement("button");talk.textContent="Hablar con ella";talk.addEventListener("click",()=>{$("#message-input").value="@"+g.name+" ¡Hola!";$("#message-input").focus()});
  const about=document.createElement("button");about.textContent="Presentarla";about.addEventListener("click",()=>sendText("Preséntame a @"+g.name));
  actions.append(talk,about);card.append(actions);panel.append(card);
}
function visibleGirls() {
  const q=normalize($("#girl-search").value);
  return state.girls.filter(g=>(state.filter==="all" || (g.group||"").includes(state.filter) || (g.species||"").includes(state.filter)) && (!q || normalize(g.name).includes(q) || normalize(g.id).includes(q) || normalize(g.group).includes(q)));
}
function renderList() {
  const list=$("#girl-list");list.innerHTML="";
  const arr=visibleGirls();$("#girl-count").textContent=arr.length;
  if(!arr.length){const empty=document.createElement("div");empty.className="loading";empty.textContent="No encontramos personajes con esa búsqueda.";list.append(empty);return}
  arr.forEach(g=>{const b=document.createElement("button");b.className="girl-item"+(state.selected?.id===g.id?" selected":"");const a=document.createElement("span");a.className="girl-avatar";a.style.setProperty("--girl-color",g.color||"#b7a4ff");a.textContent=g.emoji||"✿";const meta=document.createElement("span");meta.className="girl-meta";const name=document.createElement("strong");name.textContent=g.name;const sub=document.createElement("small");sub.textContent=g.id+" · "+(g.group||g.species||"ElemGirls");meta.append(name,sub);b.append(a,meta);b.addEventListener("click",()=>setProfile(g));list.append(b)});
}
function findGirl(token) {
  const t=normalize(token.replace(/^@/,""));
  return state.girls.find(g=>normalize(g.name)===t || normalize(g.id)===t);
}
function matchGirls(text) {
  const found=[];
  for(const g of state.girls){const n=normalize(g.name);if(n && normalize(text).includes(n) && !found.includes(g))found.push(g)}
  const ids=[...String(text).matchAll(/EG-\d{3}/gi)].map(m=>findGirl(m[0])).filter(Boolean);
  return [...new Set([...found,...ids])];
}
function profileReply(g) {
  const p=g.personality ? "Su personalidad registrada es: "+g.personality+". " : "";
  const d=g.description || "El catálogo todavía no incluye una descripción detallada.";
  return "¡Holaaa! Soy "+g.name+" ("+g.id+") "+(g.emoji||"✿")+" "+p+d+" ¿Qué te gustaría conversar conmigo?";
}
function categoryReply(text) {
  const key=normalize(text);
  const matches=state.girls.filter(g=>normalize(g.group).includes(key)||normalize(g.species).includes(key)||normalize(g.name).includes(key)).slice(0,5);
  if(matches.length)return "Encontré estas amigas relacionadas: "+matches.map(g=>g.name+" ("+g.id+")").join(", ")+". Puedes mencionarlas con @nombre.";
  return null;
}
function sendText(text) {
  const value=String(text||"").trim(); if(!value)return;
  addMessage({text:value,kind:"user"});
  const lower=normalize(value);
  if(/@\s*(todas|todos|all)\b/i.test(value)){
    const group=state.girls.slice(state.allCursor,state.allCursor+4);
    state.allCursor=(state.allCursor+4)%state.girls.length;
    addMessage({speaker:"Emochi",text:"¡Reunión de amigas! Voy a dar la palabra a algunas chicas para que el chat siga siendo fácil de leer. Puedes pedir otra ronda con @Todas."});
    group.forEach(g=>addMessage({speaker:g.name+" · "+g.id,emoji:g.emoji,text:"¡Holaaa! Soy "+g.name+". "+(g.personality? "Dicen que soy "+g.personality+". ":"")+"¡Qué alegría participar en esta conversación!"}));
    return;
  }
  const direct=matchGirls(value);
  if(direct.length){
    direct.slice(0,5).forEach(g=>addMessage({speaker:g.name+" · "+g.id,emoji:g.emoji,text:profileReply(g)}));
    if(direct.length>5)addMessage({text:"También detecté más nombres, pero mostraré hasta cinco respuestas por mensaje. Puedes mencionarlas en otro turno."});
    if(direct.length===1)setProfile(direct[0]);
    return;
  }
  const category=state.girls.filter(g=>lower.includes(normalize(g.group))||lower.includes(normalize(g.species)));
  if(category.length){
    addMessage({speaker:"Emochi",text:"¡Claro! En nuestra enciclopedia hay "+category.length+" chicas de esa categoría. Algunas son: "+category.slice(0,7).map(g=>g.name).join(", ")+". Puedes escribir @nombre para conversar con alguna."});return;
  }
  const suggestions=state.girls.filter(g=>normalize(g.name).includes(lower)||normalize(g.group).includes(lower)).slice(0,5);
  if(suggestions.length){addMessage({speaker:"Emochi",text:"¿Querías hablar de alguna de estas amigas? "+suggestions.map(g=>g.name+" ("+g.id+")").join(", ")+". Menciónala usando @nombre."});return}
  addMessage({speaker:"Emochi",text:"¡Te leo! Soy la coordinadora de ElemGirls. Puedo buscar personajes, mostrar sus fichas y organizar conversaciones grupales. Prueba @Hacki, @Lúmina-7 o @Todas. Esta versión utiliza los datos oficiales disponibles en el catálogo; todavía no tiene conectado un modelo de IA generativa."});
}
$("#chat-form").addEventListener("submit",e=>{e.preventDefault();const input=$("#message-input");sendText(input.value);input.value="";input.style.height="auto"});
$("#message-input").addEventListener("input",e=>{e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,120)+"px"});
$("#girl-search").addEventListener("input",renderList);
$("#filters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;state.filter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));renderList()});
document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>sendText(b.dataset.prompt)));
$("#clear-chat").addEventListener("click",()=>{messages.innerHTML="";welcome()});
function welcome(){addMessage({speaker:"Emochi",text:"¡Holaaaa! 🌸 Soy Emochi, la coordinadora de las amigas de ElemGirls. Ya tengo cargado el catálogo de "+state.girls.length+" chicas. Puedes hablar con una usando @suNombre, invitar a varias o escribir @Todas para organizar una reunión. ¡¿A quién saludamos primero?!"})}
async function init(){
 try{const res=await fetch("./catalog.json");if(!res.ok)throw new Error("No se pudo cargar catalog.json");state.girls=await res.json();$("#catalog-status").textContent="● "+state.girls.length+" fichas conectadas";$("#girl-count").textContent=state.girls.length;renderList();welcome();}
 catch(err){$("#catalog-status").textContent="Error al cargar";messages.innerHTML="";addMessage({speaker:"Emochi",text:"No pude cargar la enciclopedia. Comprueba que catalog.json esté publicado junto a esta página."});console.error(err)}
}
init();