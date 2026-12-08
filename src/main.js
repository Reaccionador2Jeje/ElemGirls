import './style.css';
const roster=[
{id:'aquelia',name:'Aquelia',element:'Agua',symbol:'💧',skin:'water',desc:'Amable, curiosa y juguetona. Le encanta escuchar historias y descubrir lugares nuevos.',hello:'¡Hola! Qué alegría que estés aquí. ¿Jugamos?',lines:['¡Qué rico! Las frutas fresquitas son mis favoritas 🍓','¡Jajaja! ¡Eso fue muy divertido! 💦','Me gusta cuando conversamos. Siento que nos conocemos mejor.','Una pequeña siesta junto a ti suena perfecta. 🌙']},
{id:'voltia',name:'Voltia',element:'Electricidad',symbol:'⚡',skin:'electric',desc:'Enérgica, ingeniosa y entusiasta. Siempre tiene ganas de inventar juegos.',hello:'¡Bzzzt! ¡Llegaste! ¡Tengo un montón de ideas!',lines:['¡Recargada con algo delicioso! ⚡','¡Eso tuvo más energía que una tormenta!','¡Me encanta compartir ideas contigo!','Voy a bajar un poquito la intensidad... zzz.']},
{id:'florielle',name:'Florielle',element:'Naturaleza',symbol:'🌸',skin:'nature',desc:'Tranquila, creativa y paciente. Disfruta cuidar plantas y observar mariposas.',hello:'¡Qué bonito día para estar juntas! 🌷',lines:['¡Gracias! Las bayas del jardín son deliciosas.','¡Las flores casi bailaron con nosotras!','Me hace feliz escuchar lo que tienes para contar.','Descansar bajo una sombra fresquita... qué paz.']},
{id:'glacielle',name:'Glacielle',element:'Hielo',symbol:'❄️',skin:'ice',desc:'Observadora, inteligente y amable. Es reservada al principio, pero disfruta la compañía.',hello:'Hola. Preparé un lugar fresquito para ti. ❄️',lines:['Gracias. ¡Un refrigerio perfecto!','¡Eso fue genial! Aunque no pienso admitir que me emocioné.','Creo que cada vez tenemos más confianza.','Un ratito de calma me vendrá muy bien.']},
{id:'magmara',name:'Magmara',element:'Magma',symbol:'🌋',skin:'fire',desc:'Valiente, expresiva y protectora. Le gustan los desafíos y las historias emocionantes.',hello:'¡Hey! ¡La aventura acaba de empezar! 🔥',lines:['¡Delicioso! ¡Tengo energía para todo!','¡Eso sí que fue emocionante!','¡Me encantan nuestras charlas!','Hasta las llamas necesitan una pausa.']}
];
const fresh=()=>({pet:null,hunger:80,energy:80,happiness:80,friendship:0,xp:0,level:1,day:1,last:Date.now()});
let s;try{s={...fresh(),...JSON.parse(localStorage.getItem('elemgirls-save')||'{}')}}catch{s=fresh()}
const $=q=>document.querySelector(q), cap=n=>Math.max(0,Math.min(100,Math.round(n))), pet=()=>roster.find(x=>x.id===s.pet);
function save(){s.last=Date.now();localStorage.setItem('elemgirls-save',JSON.stringify(s))}
function say(t){$('#dialogue').textContent=t}
function notify(t){const n=$('#toast');n.textContent=t;n.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>n.classList.remove('show'),2200)}
function renderChoices(){$('#choices').innerHTML=roster.map(c=>`<button class="choice ${c.skin}" data-pick="${c.id}"><div class="mini"><i></i><span><b></b><b></b></span></div><strong>${c.name}</strong><small>${c.symbol} ${c.element}</small><em>Conocerla →</em></button>`).join('');document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>adopt(b.dataset.pick))}
function adopt(id){s={...fresh(),pet:id};save();render();say(pet().hello);notify(pet().name+' ahora es tu compañera.')}
function render(){const c=pet();$('#adoption').classList.toggle('hidden',!!c);$('#game').classList.toggle('hidden',!c);if(!c)return;
$('#petname').textContent=c.name;$('#name').textContent=c.name;$('#description').textContent=c.desc;$('#symbol').textContent=c.symbol;$('#avatar').textContent=c.symbol;$('#day').textContent='Día '+s.day;$('#pet').className='pet '+c.skin;$('#mood').textContent=s.happiness>65?'Está feliz de verte ✨':s.happiness>30?'Quiere pasar tiempo contigo':'Necesita un poco de cariño';
$('#level').textContent=s.level;$('#xp').textContent=s.xp+' / 100 XP';$('#xpbar').style.width=s.xp+'%';
const labels={hunger:['🍎 Hambre','hunger'],energy:['⚡ Energía','energy'],happiness:['💖 Felicidad','happiness'],friendship:['🤝 Amistad','friendship']};
$('#stats').innerHTML=Object.entries(labels).map(([k,v])=>`<div class="statrow"><span>${v[0]}</span><b>${s[k]}%</b></div><div class="bar"><i class="${k}" style="width:${s[k]}%"></i></div>`).join('');
$('#collection').innerHTML=roster.map(x=>`<span class="chip">${x.id===s.pet?x.symbol+' '+x.name:'🔒 ???'}</span>`).join('');
}
function xp(n){s.xp+=n;if(s.xp>=100){s.xp-=100;s.level++;s.happiness=cap(s.happiness+8);notify('¡'+pet().name+' subió al nivel '+s.level+'!')}}
function act(a){const c=pet();if(!c)return;const i={feed:0,play:1,talk:2,rest:3}[a];
if(a==='feed'){if(s.hunger>=100)return notify(c.name+' ya está satisfecha.');s.hunger=cap(s.hunger+24);s.happiness=cap(s.happiness+4);xp(8)}
if(a==='play'){if(s.energy<15)return notify(c.name+' necesita descansar primero.');s.energy=cap(s.energy-15);s.hunger=cap(s.hunger-7);s.happiness=cap(s.happiness+18);s.friendship=cap(s.friendship+3);xp(18)}
if(a==='talk'){s.friendship=cap(s.friendship+7);s.happiness=cap(s.happiness+6);xp(12)}
if(a==='rest'){s.energy=cap(s.energy+28);s.hunger=cap(s.hunger-3);xp(5)}
say(c.lines[i]);$('#last').textContent=({feed:'Compartieron una merienda',play:'Jugaron juntas',talk:'Conversaron un rato',rest:'Se tomaron un descanso'})[a]+'.';save();render()}
document.querySelectorAll('[data-do]').forEach(b=>b.onclick=()=>act(b.dataset.do));
$('#reset').?.addEventListener?.('click',()=>{});
$('#toast').textContent='';
renderChoices();
const elapsed=Math.min(12,Math.floor((Date.now()-s.last)/3600000));if(s.pet&&elapsed){s.hunger=cap(s.hunger-elapsed*3);s.energy=cap(s.energy-elapsed*2);s.happiness=cap(s.happiness-elapsed*2)}
render();save();
setInterval(()=>{if(!pet())return;s.hunger=cap(s.hunger-1);s.energy=cap(s.energy-1);if(s.hunger<25||s.energy<20)s.happiness=cap(s.happiness-1);save();render()},60000);
window.addEventListener('beforeunload',save);