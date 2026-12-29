// 設定推測とデータの移行。画面に依存しない計算部分。
const APP = 'sao2-counter';
const KEY = APP + '-v3';
const MAX = 999999999;
const IDS = Object.keys(FIELDS);
const SIX = [1,2,3,4,5,6];
const shared = ['NC5','NC19','NC17','NF15'];
const defaults = {sniper:'raw', screen:'raw'};
const byHit = Object.fromEntries(FACTORS.map(f => [f.hit,f]));
const recordRows = GROUPS.flatMap(g => g.rows.map(r => ({...r,group:g.title,tab:g.tab})));

function localDate(){
  const d = new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function empty(){
  return {counts:Object.fromEntries(IDS.map(id=>[id,0])),tracked:[],legacy:{},...defaults,
    memo:'',name:'',date:localDate(),confirmed:0};
}
function usedRates(f,s){
  if(f.group==='スナイパー2個' && s.sniper==='off')return null;
  if(f.group==='AT終了画面' && s.screen==='off')return null;
  return f.rates;
}
// 試行数を共用する4項目は、各々が記録対象の時だけ「0回」を証拠に含める。
function observation(f,s){
  const n = f.base ? s.counts[f.base] : null, k = s.counts[f.hit];
  const rates = usedRates(f,s);
  let reason = '';
  if(!rates) reason = '記録のみ';
  else if(shared.includes(f.hit) && !s.tracked.includes(f.hit)) reason = '対象外';
  else if(f.base && k>n) reason = n ? '試行超過' : '分母未入力';
  else if(f.base ? !n : !k) reason = '未入力';
  return {f,n,k,rates,reason};
}
function predict(s){
  const log = SIX.map(()=>0);
  const obs = FACTORS.map(f=>observation(f,s));
  let active=0;
  for(const {f,n,k,rates,reason} of obs){
    if(reason) continue;
    active++;
    // 二項係数・多項係数は全設定で同じため、正規化時に相殺される。
    rates.forEach((p,i)=>{
      if(k>0) log[i] += k*Math.log(p);
      if(f.base && n>k) log[i] += (n-k)*Math.log1p(-p);
    });
  }
  const max=Math.max(...log);
  if(!Number.isFinite(max))return {obs,active,error:true,p:null};
  const w=log.map(v=>Math.exp(v-max)), sum=w.reduce((a,b)=>a+b,0);
  const p=w.map(v=>v/sum);
  return {obs,active,p,log,high:p[3]+p[4]+p[5],top:p[4]+p[5],
    leaders:SIX.filter(i=>Math.abs(log[i-1]-max)<1e-9)};
}
function setCount(s,id,value){
  if(!IDS.includes(id) || !Number.isSafeInteger(value) || value<0 || value>MAX) return;
  const wasZero=s.counts[id]===0;
  s.counts[id]=value;
  if(wasZero && value>0 && shared.includes(id) && !s.tracked.includes(id)) s.tracked.push(id);
}
function warnings(s,result){
  const a=result.obs.filter(x=>['試行超過','分母未入力'].includes(x.reason)).map(x=>x.f.title);
  for(const r of recordRows) if(r.win && s.counts[r.win]>s.counts[r.id]) a.push(r.group+'・'+r.label);
  if(s.counts.AF3>s.counts.AC3) a.push('荒野スタート・当選');
  if(s.counts.AF5>s.counts.AC5) a.push('バギースタート・当選');
  return a;
}
function ensure(ok){if(!ok)throw Error('データ形式または数値を確認してください。');}
function number(n){ensure(Number.isSafeInteger(n) && n>=0 && n<=MAX);return n;}
function object(x){return x!=null && typeof x==='object' && !Array.isArray(x);}
function readRun(x){
  ensure(object(x) && object(x.counts) && object(x.legacy) && Array.isArray(x.tracked));
  const s=empty();
  for(const id of IDS) s.counts[id]=number(x.counts[id]);
  for(const k of Object.keys(x.legacy)){ensure(Object.hasOwn(LEGACY,k));s.legacy[k]=number(x.legacy[k]);}
  ensure(x.tracked.every(k=>shared.includes(k)));
  s.tracked=[...new Set(x.tracked)];
  for(const k of ['screen','sniper']){ensure(['raw','off'].includes(x[k]));s[k]=x[k];}
  for(const k of ['memo','name','date']){ensure(typeof x[k]==='string');s[k]=x[k];}
  ensure(/^\d{4}-\d{2}-\d{2}$/.test(s.date) && [0,...SIX].includes(x.confirmed));
  s.confirmed=x.confirmed;
  return s;
}
function unpack(x,fromFile=false){
  ensure(object(x) && (!fromFile || x.app===APP));
  if(x.version===3){
    ensure(x.app===APP && Array.isArray(x.history));
    return {current:readRun(x.current),history:x.history.map(readRun)};
  }
  ensure([1,2].includes(x.version) && object(x.counts));
  const s=empty();
  const known=x.version===1?Object.keys(V1_TO_V2):[...Object.keys(V2_TO_V3),...Object.keys(LEGACY)];
  ensure(Object.keys(x.counts).length>0 && Object.keys(x.counts).every(k=>known.includes(k)));
  for(const id of known){
    const k=x.version===1?V1_TO_V2[id]:id;
    const n=number(x.counts[id]??0);
    if(Object.hasOwn(LEGACY,k)){if(n)s.legacy[k]=n;}
    else s.counts[V2_TO_V3[k]]=n;
  }
  if(typeof x.memo==='string') s.memo=x.memo;
  return {current:s,history:[]};
}
function pack(db){return {app:APP,version:3,current:db.current,history:db.history};}

// 収集項目の割合を比較するときに使う分母。同じ実戦内の同じ種類の合計だけを使う。
const compareGroups = GROUPS.concat([{
  title:'AT開始時ステージ',
  rows:[{id:'AC3',win:'AF3',label:'荒野スタート'},{id:'AC5',win:'AF5',label:'バギースタート'}]
}]);
function population(row){
  if(row.win) return [row.id];
  const group=GROUPS.find(g=>g.title===row.group);
  return group.rows.filter(r=>{
    if(row.tab==='対戦相手') return r.label[0]===row.label[0];
    if(row.tab==='報酬') return r.label.startsWith('漁夫')===row.label.startsWith('漁夫');
    return true;
  }).map(r=>r.id);
}
function aggregate(runs,row){
  const ids=population(row);
  let n=0,k=0,samples=0,bad=0;
  for(const s of runs){
    const denominator=ids.reduce((a,id)=>a+s.counts[id],0);
    const numerator=s.counts[row.win||row.id];
    if(numerator>denominator){bad++;continue;}
    if(!denominator)continue;
    n+=denominator;k+=numerator;samples++;
  }
  return {n,k,samples,bad};
}
function csvCell(v){
  let s=String(v??'');
  if(/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
}
const precision=v=>v==null?'':(v*100).toFixed(6)+'%';
function csvData(runs){
  const rows=[['実戦ID','日付','実戦名','確認した設定','設定1推測','設定2推測','設定3推測','設定4推測','設定5推測','設定6推測','設定4以上','設定5以上','推測に使用した項目数','弾痕2個の扱い','終了画面の扱い','用途','分類','項目','種別','回数','分母','実測率','判別への反映','シート','ラベルセル','メモ']];
  const modes={off:'記録のみ',raw:'Excel値'};
  runs.forEach((s,i)=>{
    const b=predict(s);
    const meta=[i+1,s.date,s.name,s.confirmed||'未確認',...SIX.map(v=>precision(b.p?.[v-1])),precision(b.high),precision(b.top),b.active,modes[s.sniper],modes[s.screen]];
    function emit(id,role,group,label,kind,n,usage){
      const k=s.counts[id];
      rows.push([...meta,role,group,label,kind,k,n,n && k<=n ?precision(k/n):'',usage,...FIELDS[id].slice(0,2),s.memo]);
    }
    for(const id of IDS.filter(k=>!k.startsWith('S'))){
      const f=b.obs.find(o=>o.f.hit===id), bases=b.obs.filter(o=>o.f.base===id);
      const aux=id==='AF3'||id==='AF5';
      const label=aux?(id==='AF3'?'荒野スタート・当選':'バギースタート・当選'):f?.f.title||FIELDS[id][2];
      const category=f?.f.group||bases[0]?.f.group||'AT開始時';
      emit(id,aux?'記録専用':'設定判別',category,label,aux?'当選':bases.length?'試行':f?.f.base?'当選・出現':'出現',
        aux?s.counts[id==='AF3'?'AC3':'AC5']:f?.n,aux?'記録のみ':f?(f.reason||'反映'):(bases.some(o=>!o.reason)?'分母に使用':'未使用'));
    }
    for(const r of recordRows){
      const n=population(r).reduce((a,k)=>a+s.counts[k],0);
      emit(r.id,'記録専用',r.group,r.label,r.win?'試行':'出現',r.win?null:n,'対象外');
      if(r.win)emit(r.win,'記録専用',r.group,r.label,'当選',n,'対象外');
    }
    for(const [key,value] of Object.entries(s.legacy)){
      rows.push([...meta,'旧版',LEGACY[key][0],'200','出現',value,'','','対象外','旧版',key,s.memo]);
    }
  });
  return '\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n');
}
