const $=id=>document.getElementById(id);
const all=(selector,root=document)=>[...root.querySelectorAll(selector)];
const html=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const fmt=v=>v.toLocaleString('ja-JP');
function percent(v){
  if(v==null)return '—';
  if(v===0)return '0%';
  if(v>0 && v<.0005)return '<0.1%';
  if(v<1 && v>.9995)return '>99.9%';
  return (v*100).toFixed(1)+'%';
}
function ratio(n,k,unit=false){
  if(k>n)return n?'試行超過':'分母なし';
  if(!n)return '—';
  if(unit && k>0)return '1/'+(n/k).toLocaleString('ja-JP',{maximumFractionDigits:1});
  return percent(k/n);
}
function option(value,label,active){
  return '<option value="'+html(value)+'"'+(value===active?' selected':'')+'>'+html(label)+'</option>';
}
function act(id,label,cls='btn',data=''){
  return '<button class="'+cls+'" data-do="'+id+'" '+data+'>'+label+'</button>';
}
function head(title,extra=''){
  return '<div class="sectionHead"><h2>'+title+'</h2>'+extra+'</div>';
}
function section(title,cards,extra='',id=''){
  return '<section class="group"'+(id?' id="'+id+'"':'')+'>'+head(title,extra)+'<div class="grid">'+cards+'</div></section>';
}
function step(id,title,hint=''){
  const lab=html(title+(hint?' '+hint:''));
  return '<div class="step" data-id="'+id+'">'+(hint?'<span>'+hint.replace('CZ当選','CZ<wbr>当選').replace('確定CZ','確定<wbr>CZ').replace('チャージ','チャー<wbr>ジ')+'</span>':'')+
    '<button class="minus" aria-label="'+lab+'を1減らす" data-change="-1">'+icon('minus')+'</button>'+
    '<input inputmode="numeric" autocomplete="off" pattern="[0-9]*" aria-label="'+lab+'" maxlength="9" type="text">'+
    '<button class="plus" aria-label="'+lab+'を1増やす" data-change="1">'+icon('plus')+'</button></div>';
}
function cardHead(title,extra=''){
  return '<div class="cardHead"><h3>'+title+'</h3>'+extra+'</div>';
}
function diagram(pattern){
  return '<div class="pattern" aria-hidden="true">'+Array.from({length:9},(_,i)=>'<b class="'+(pattern.includes(i)?'mark':'')+'"></b>').join('')+'</div>';
}
function single(id,label,pattern=null,context=''){
  return '<div class="card surface">'+cardHead(label)+(pattern?diagram(pattern):'')+step(id,context+label.replace(/<[^>]*>/g,''))+'</div>';
}
function stat(n,k,reciprocal=false){
  return '<span class="rate" data-n="'+n+'" data-k="'+k+'" data-recip="'+Number(reciprocal)+'"></span>';
}
function pair(n,k,title,win='当選',base='試行',context=''){
  return '<div class="card surface pair">'+cardHead(title,stat(n,k))+step(n,context+title,base)+step(k,context+title,win)+'</div>';
}
function total(id,title,games=false){
  const buttons=games?'<div class="add">'+act('add','+100','mini','data-val="100"')+act('add','+1000','mini','data-val="1000"')+'</div>':'';
  return '<div class="card surface total">'+cardHead(title,buttons)+step(id,title)+'</div>';
}
function linked(id,label){
  const f=byHit[id];
  return '<div class="card surface linked">'+cardHead(label)+step(id,label)+
    '<div class="between"><label class="tracking"><input type="checkbox" data-track="'+id+'">判別に使う</label>'+stat(f.base,id,!!f.denom)+'</div></div>';
}
function normalView(){
  return section('ゲーム数・直撃',total('NC3','総合ゲーム数',true)+linked('NC5','共通チャンス目B')+linked('NC19','AT直撃'),
    act('guide',icon('info')+'0回の扱い','textbtn'))+
    section('小役・CZ当選',pair('NC7','NF7','共通チャンス目AB','確定CZ')+
      pair('NC9','NF9','低確中スイカ','チャージ')+pair('NC11','NC13','低確中強チェリー','CZ当選')+
      pair('NF11','NF13','高確中チェリー','CZ当選')+pair('NC21','NC23','バレットカウンター','CZ当選'),
      '<span class="hint">試行と当選は別々に入力</span>')+
    section('CZ失敗時',total('NC15','CZ失敗回数')+linked('NC17','アイテム獲得')+linked('NF15','暗夜の決闘発生'));
}
function czView(){
  return section('CZ弾痕別の当選率',FACTORS.filter(f=>f.group==='CZ').map((f,i)=>pair(f.base,f.hit,'弾痕 '+i+'個')).join(''),
    '<span class="hint">0〜9個</span>');
}
function atView(){
  return section('AT開始時ステージ',pair('AC3','AF3','荒野スタート','当選','開始')+pair('AC5','AF5','バギースタート','当選','開始'),
    '<span class="hint">開始回数のみ判別に使用</span>')+
    section('AT継続・デスガン',pair('AC7','AF7','ATセット','継続')+pair('AC13','AF13','未到達デスガン1,2戦目'))+
    section('スナイパーチャンス 2個',single('AC9','中中・右中',[4,5])+single('AF9','中中・右上',[4,2])+single('AC11','中中・中上',[4,1]),
      act('detail',modeLabel('sniper')+icon('next'),'textbtn'),'sniper');
}
function endView(){
  return section('AT終了画面',['AC15','AF15','AC17','AF17','AC19','AF19','AC21','AF21','AC23','AC25'].map(id=>single(id,FIELDS[id][2])).join(''),
    act('detail',modeLabel('screen')+icon('next'),'textbtn'))+
    section('トロフィー',FACTORS.filter(f=>f.group==='トロフィー').map((f,i)=>single(f.hit,'<i class="medal m'+i+'"></i>'+f.title)).join(''));
}
const NAV=[['通常時','CZ','AT','終了画面・トロフィー'],['引き戻し','G数','対戦相手','弾痕','報酬','デスガン']];
const filters={
 'G数':['初回','2回目以降','4回目以降'],
 '対戦相手':['1回目','2回目','4回目'],
 '弾痕':['スナイパー','デスガン'],
 '報酬':['1回目','2回目','デスガン','4回目']
};
const sub=Object.fromEntries(Object.keys(filters).map(t=>[t,0]));
let mode=0,tabs=[0,0];
function dataView(t){
  const filter=filters[t], part=filter?.[sub[t]];
  let out='<div class="context">'+icon('info')+'このタブの記録は設定推測に含みません。</div>';
  if(filter)out+='<div class="filters">'+filter.map((f,i)=>'<button data-part="'+i+'" aria-pressed="'+(f===part)+'">'+f+'</button>').join('')+'</div>';
  if(t==='弾痕' && sub[t]===0)out+=act('sniper','2個の入力は「設定判別 → AT」へ'+icon('next'),'linkrow');
  for(const g of GROUPS.filter(g=>g.tab===t)){
    let rows=g.rows;
    if(filter){
      if(t==='G数' || t==='対戦相手')rows=rows.filter(r=>r.label.startsWith(part));
      else if(!g.title.startsWith(part))continue;
    }
    const title=g.title.replace('AT中G数による狙撃手チャンス突入率','AT中の狙撃手チャンス突入率').replace('狙撃手チャンス報酬(',' 報酬（').replace(')','）').replaceAll('　',' ');
    const cards=rows.map(r=>r.win?pair(r.id,r.win,r.label,'当選','試行',g.title+' '):single(r.id,r.label,r.pattern,g.title+' ')).join('');
    const total=rows[0].win||t==='報酬'?'':'<span class="hint" data-sum="'+rows.map(r=>r.id).join(',')+'"></span>';
    out+=section(title,cards,total);
  }
  return out;
}
function paint(){
  document.body.classList.toggle('collect',mode===1);
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.mode)===mode));
  const i=tabs[mode];
  $('tabs').innerHTML=NAV[mode].map((t,j)=>'<button data-tab="'+j+'" aria-pressed="'+(i===j)+'">'+t+'</button>').join('');
  $('content').innerHTML=mode?dataView(NAV[1][i]):[normalView,czView,atView,endView][i]();
  refresh();
}
function bars(){
  $('bars').innerHTML=SIX.map(i=>'<div id="b'+i+'" class="bar"><span>設定'+i+'</span><b><i></i></b><strong>—</strong></div>').join('');
}
function dash(r){
  $('used').textContent=r.active?r.active+'項目':'入力前';
  $('shortDetail').textContent=r.active?'内訳 '+r.active+'件':'内訳 0件';
  $('high').textContent=percent(r.high);
  $('highest').textContent=percent(r.top);
  $('estimateState').textContent=r.error?'条件を確認してください':!r.active?'入力前は各設定が均等です':'参考値 • 各設定を同じ確率と仮定';
  SIX.forEach(i=>{
    const b=$('b'+i),v=r.p?.[i-1];
    b.querySelector('strong').textContent=percent(v);
    b.querySelector('i').style.width=((v||0)*100)+'%';
    b.classList.toggle('lead',!!r.active && r.leaders?.includes(i) && r.leaders.length<6);
  });
  const errors=warnings(run(),r);
  $('warning').hidden=!r.error && !errors.length;
  $('warning').textContent=r.error?'計算条件を確認してください ›':errors.length+'件の入力を確認してください　›';
}
function updateNumber(input,v){
  input.value=String(v);
  input.style.setProperty('--digits',String(input.value.length));
}
function refresh(){
  const s=run(),c=s.counts;
  dash(predict(s));
  $('undo').disabled=!past.length;
  $('totalGame').textContent=fmt(c.NC3)+' G';
  $('runTitle').textContent=s.name||s.date.replaceAll('-','/');
  if($('quickMemo').value!==s.memo)$('quickMemo').value=s.memo;
  all('.step').forEach(el=>{
    const v=c[el.dataset.id];
    const input=el.querySelector('input');
    if(document.activeElement!==input)updateNumber(input,v);
    el.querySelector('.minus').disabled=v===0;
    el.querySelector('.plus').disabled=v>=MAX;
  });
  all('[data-track]').forEach(b=>b.checked=s.tracked.includes(b.dataset.track));
  all('[data-n]').forEach(e=>{
    const n=c[e.dataset.n],k=c[e.dataset.k],paused=shared.includes(e.dataset.k) && !s.tracked.includes(e.dataset.k);
    e.textContent=paused?'—':ratio(n,k,e.dataset.recip==='1');
    e.classList.toggle('invalid',!paused && k>n);
  });
  all('[data-sum]').forEach(el=>el.textContent='計 '+fmt(el.dataset.sum.split(',').reduce((sum,k)=>sum+c[k],0))+'回');
}
