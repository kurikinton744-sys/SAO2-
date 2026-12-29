let db={current:empty(),history:[]},past=[],locked=false,lastStored=null;
const run=()=>db.current;
let timer;
function notice(t){
  const x=$('toast');
  ($('dialog').open?$('dialog'):document.body).append(x);
  x.textContent=t;x.classList.add('show');
  clearTimeout(timer);timer=setTimeout(()=>x.classList.remove('show'),3400);
}
function storageError(msg){
  $('saveState').textContent='未保存';
  $('saveState').classList.add('bad');
  $('nosave').textContent=msg+' 「保存・履歴」からJSONで保存してください。';
  $('nosave').hidden=false;
}
function persist(){
  if(locked)return;
  try{
    if(lastStored!==localStorage.getItem(KEY)){
      locked=true;
      storageError('別のタブで記録が変わりました。自動保存を止めました。');
      return;
    }
    const raw=JSON.stringify(pack(db));
    localStorage.setItem(KEY,raw);lastStored=raw;
    $('saveState').textContent='自動保存済み';
    $('saveState').classList.remove('bad');
    $('nosave').hidden=true;
  }catch(e){storageError('端末に保存できません。');}
}
function loadData(){
  try{
    lastStored=localStorage.getItem(KEY);
    const raw=lastStored??localStorage.getItem(APP+'-v2')??localStorage.getItem(APP+'-v1');
    if(raw!=null){
      const source=JSON.parse(raw);
      db=unpack(source);
      if(source.version!==3)notice('旧版の記録を引き継ぎました。旧報酬200は別に保管しています。');
    }
  }catch(e){locked=true;storageError('保存内容を読み取れず、自動保存を止めました。');return;}
  persist();
}
function remember(full=false){
  past.push(full?{db}:{counts:{...run().counts},tracked:[...run().tracked],legacy:{...run().legacy},screen:run().screen,sniper:run().sniper});
  if(past.length>100)past.shift();
}
function commit(redraw=false){
  persist();
  if(redraw)paint();else refresh();
}
function replace(next,message){
  remember(true);db=next;
  $('dialog').close();commit(true);
  window.scrollTo(0,0);notice(message);
}
function adjust(id,value){
  if(value===run().counts[id])return;
  if(!Number.isSafeInteger(value)||value<0||value>MAX){notice('0～999999999の整数を入力してください。');refresh();return;}
  remember();setCount(run(),id,value);commit();
}
function hasData(s){
  return IDS.some(k=>s.counts[k]>0) || Object.keys(s.legacy).length>0 || s.name || s.memo || s.confirmed;
}
function download(ext,content,suffix=''){
  const a=document.createElement('a');
  const url=URL.createObjectURL(new Blob([content],{type:ext==='csv'?'text/csv;charset=utf-8':'application/json'}));
  a.href=url;
  a.download='SAO2_'+localDate().replaceAll('-','')+suffix+'.'+ext;
  $('dialog').append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function restoreFile(file){
  if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    const next=unpack(data,true);
    if(data.version!==3) next.history=db.history;
    const message=data.version===3?'現在の入力と履歴をJSONの内容（履歴'+next.history.length+'件）に置き換えますか？':'現在の入力を旧版データに置き換えますか？ 履歴は残ります。';
    if(confirm(message)){
      replace(next,'読み込みました');
    }
  }catch(e){alert('読み込めませんでした。SAO2カウンターのJSONファイルを確認してください。');}
  finally{$('import').value='';}
}
function atStart(){window.scrollTo(0,0);}
const actions={
  undo(){
    const prev=past.pop();if(!prev)return;
    if(prev.db)db=prev.db;else Object.assign(run(),prev);
    commit(true);notice('直前の操作を戻しました');
  },
  close(){ $('dialog').close(); },
  add(b){adjust('NC3',run().counts.NC3+Number(b.dataset.val));},
  sniper(){mode=0;tabs[0]=2;paint();$('sniper').scrollIntoView({block:'center'});},
  detail:details,manage,guide,compare,
  csv(){download('csv',csvData([run()]));},
  oneCsv(b){download('csv',csvData([db.history[b.dataset.index]]),'_実戦'+(Number(b.dataset.index)+1));},
  csvAll(){download('csv',csvData(db.history),'_全履歴');},
  backup(){download('json',JSON.stringify(pack(db),null,2),'_backup');},
  restore(){$('import').click();},
  archive(){
    if(!hasData(run())){notice('保存する実戦データを入力してください。');return;}
    if(!confirm('この実戦を履歴に保存して、新しい実戦を始めますか？'))return;
    const s=empty();s.sniper=run().sniper;s.screen=run().screen;
    replace({current:s,history:[run(),...db.history]},'履歴に保存しました');
  },
  reset(){
    if(!confirm('今回の全カウントと旧報酬を0に戻しますか？ 実戦名・メモ・日付・履歴は残ります。'))return;
    const s=run();
    replace({current:{...empty(),name:s.name,memo:s.memo,date:s.date,sniper:s.sniper,screen:s.screen},history:db.history},'カウントをリセットしました');
  },
  resume(b){
    const i=Number(b.dataset.index);
    if(!confirm('選んだ実戦を履歴から取り出して再開しますか？ 現在の入力がある場合は履歴に残します。'))return;
    const history=db.history.filter((_,j)=>i!==j);
    if(hasData(run()))history.unshift(run());
    replace({current:readRun(db.history[i]),history},'実戦を再開しました');
  },
  remove(b){
    const i=Number(b.dataset.index);
    if(!confirm('選択した実戦を履歴から削除しますか？'))return;
    replace({current:readRun(run()),history:db.history.filter((_,j)=>i!==j)},'履歴を1件削除しました');
  },
  convert(){
    const items=Object.entries(run().legacy);
    if(!confirm('旧版で200に記録した回数を、同じ報酬の300に加算しますか？ 旧200の記録は空になります。'))return;
    if(items.some(([k,n])=>run().counts[LEGACY[k][1]]+n>MAX)){notice('上限を超えます。');return;}
    remember();
    for(const [k,n] of items)run().counts[LEGACY[k][1]]+=n;
    run().legacy={};commit();manage();notice('300に移しました');
  }
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const d=b.dataset;
  if(d.do && Object.hasOwn(actions,d.do)){actions[d.do](b);return;}
  if(d.change){
    const id=b.closest('.step').dataset.id;
    adjust(id,run().counts[id]+Number(d.change));return;
  }
  if(d.mode!==undefined)mode=Number(d.mode);
  else if(d.tab!==undefined)tabs[mode]=Number(d.tab);
  else if(d.part!==undefined)sub[NAV[mode][tabs[mode]]]=Number(d.part);
  else return;
  paint();atStart();
});
document.addEventListener('focusin',e=>{
  const x=e.target;
  if(x.matches('.step input'))x.select();
});
document.addEventListener('focusout',e=>{
  const x=e.target;
  if(!x.matches('.step input'))return;
  const id=x.closest('.step').dataset.id;
  const v=x.value.trim().normalize('NFKC');
  if(/^\d*$/.test(v)) adjust(id,Number(v));
  else notice('0以上の整数を入力してください。');
  updateNumber(x,run().counts[id]);
});
document.addEventListener('keydown',e=>{
  const x=e.target;
  if(!x.matches('.step input')||e.isComposing)return;
  if(e.key==='Escape')x.value=run().counts[x.closest('.step').dataset.id];
  if(e.key==='Enter'||e.key==='Escape')x.blur();
});
document.addEventListener('input',e=>{
  const x=e.target;
  if(x.matches('.step input')){x.style.setProperty('--digits',String(x.value.length));return;}
  if(x.id==='memo'||x.id==='quickMemo'){run().memo=x.value;$('quickMemo').value=x.value;}
  else if(x.id==='name')run().name=x.value;
  else if(x.id==='date' && /^\d{4}-\d{2}-\d{2}$/.test(x.value))run().date=x.value;
  else if(x.id==='confirmed')run().confirmed=Number(x.value);
  else return;
  $('runTitle').textContent=run().name||run().date.replaceAll('-','/');persist();
});
document.addEventListener('change',e=>{
  const x=e.target,d=x.dataset;
  if(d.track){
    remember();
    run().tracked=run().tracked.filter(k=>k!==d.track);
    if(x.checked)run().tracked.push(d.track);
    commit();
  }else if(d.model){
    remember();run()[d.model]=x.value;commit(true);details();
  }else if(x.id==='import')restoreFile(x.files[0]);
  else if(x.id==='compareId'){compareId=x.value;compare();}
  else if(x.id==='date')x.value=run().date;
});
window.addEventListener('pagehide',()=>{if(document.activeElement?.matches('.step input'))document.activeElement.blur();});
document.addEventListener('visibilitychange',()=>{if(document.hidden && document.activeElement?.matches('.step input'))document.activeElement.blur();});
loadData();bars();paint();
