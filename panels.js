function show(title,body){
  $('dialogTitle').textContent=title;
  $('panel').innerHTML=body;
  if(!$('dialog').open)$('dialog').showModal();
  $('dialog').scrollTop=0;
}
function modeLabel(key){
  return {raw:'Excel値',off:'記録のみ'}[run()[key]];
}
function modeChoice(id,label){
  const opts=[['off','記録のみ'],['raw','Excel値を使用']];
  return '<label class="stack">'+label+'<select data-model="'+id+'">'+opts.map(([k,l])=>option(k,l,run()[id])).join('')+'</select></label>';
}
function rateReference(f,rates,i){
  if(f.denom)return '1/'+f.denom[i];
  return Number((rates[i]*100).toFixed(4))+'%';
}
function details(){
  const s=run(),r=predict(s),errs=warnings(s,r);
  let out=errs.length?'<div class="warn">試行回数または分母が足りません。該当する率は計算から外しています。<ul>'+errs.map(err=>'<li>'+html(err)+'</li>').join('')+'</ul></div>':'';
  out+='<h3>推測に使う確率</h3>'+modeChoice('sniper','スナイパーチャンスの弾痕2個')+
    modeChoice('screen','AT終了画面')+
    '<p class="small">弾痕2個とAT終了画面は更新版Excelの確率を使用します。記録のみを選ぶと、そのグループの全項目を推測から外します。</p>';
  const included=r.obs.filter(o=>!o.reason);
  out+='<h3>反映中の項目（'+included.length+'）</h3>';
  if(!included.length)out+='<p>まだ判別に使える記録がありません。</p>';
  for(const o of included)out+='<div class="line"><span>'+o.f.title+'</span><b>'+(o.n===null?o.k+'回':o.k+' / '+o.n+'　'+html(ratio(o.n,o.k,!!o.f.denom)))+'</b></div>';
  out+='<h3>設定別の確率表</h3><p>各項目を開くと、設定1～6の数値を確認できます。トロフィーの「対象」は候補に残る設定です。</p>';
  const groups=[...new Set(FACTORS.map(f=>f.group))];
  for(const g of groups){
    out+='<details><summary>'+g+'</summary>';
    for(const o of r.obs.filter(o=>o.f.group===g)){
      const f=o.f;
      out+='<div class="line"><b>'+f.title+'</b><small>'+(o.reason||'反映中')+'</small></div>';
      const table=(arr)=>'<div class="refs">'+SIX.map((i)=>'<span>設定'+i+'<b>'+(g==='トロフィー'?(arr[i-1]?'対象':'除外'):rateReference(f,arr,i-1))+'</b></span>').join('')+'</div>';
      out+=table(f.rates);
    }
    out+='</details>';
  }
  show('判別の内訳・条件',out+act('guide',icon('help')+'計算方法・使い方','btn full'));
}
function guide(){
  show('使い方・計算方法',
    '<h3>実戦中の入力</h3><p>＋と−で1ずつ増減します。数字をタップすると直接入力できます。試行と当選は別々に数えてください。誤入力は「戻す」で直せます。</p>'+
    '<h3>0回と未記録の違い</h3><p>総合ゲーム数とCZ失敗回数を共用する4項目は、1回以上の入力で「判別に使う」がオンになります。観測して0回だった場合は自分でオンにしてください。回数を減らして0に戻した場合もオンのままです。数えていない場合はオフにします。</p>'+
    '<p>それ以外の試行・当選の組では、試行が1回以上なら当選0回も計算に使います。当選が試行より多い場合は警告を出し、その率を除外します。</p>'+
    '<h3>記録したデータを比較する</h3><p>「データ収集」の全項目と、荒野・バギーの当選回数は記録専用です。設定推測は変わりません。弾痕2個は「設定判別 → AT」から入力します。</p>'+
    '<p>1台・1実戦ごとに「保存・履歴」から履歴に残します。設定が確認できた場合だけ設定欄を選びます。比較では未確認の実戦も分けて表示します。</p>'+
    '<h3>推測値の読み方</h3><p>入力前の設定1～6はそれぞれ1/6です。Excelの「設定1」シートを使い、試行と当選は二項分布、開始ステージ・弾痕2個・終了画面は各パターンの出現確率の積で比較します。トロフィーは候補を絞ります。</p>'+
    '<p>表の参照先は入力名に合わせました。共通チャンス目Bは総合ゲーム数を分母にします。未到達デスガンは同じ行の当選回数を、終了画面はそれぞれの出現回数を使います。</p>'+
    '<p>項目が独立であると仮定した参考値です。同じ出来事に関連する項目や一部だけを選んで記録した場合、推測が偏ることがあります。表示は丸めるため合計は100%からずれる場合があります。</p>'+
    '<h3>記録を守るには</h3><p>自動保存先はこのブラウザ内です。別の端末には同期されません。定期的に「保存・履歴」からJSONを保存してください。CSVはExcelでの分析用です。</p>'+
    act('detail','判別の内訳・条件'+icon('next'),'btn full'));
}
function manage(){
  const s=run(),old=Object.entries(s.legacy);
  let out='<div class="formgrid"><label class="stack">日付<input id="date" type="date" value="'+s.date+'"></label>'+
    '<label class="stack">確認した設定<select id="confirmed">'+[0,...SIX].map(i=>option(i,i?'設定'+i:'未確認',s.confirmed)).join('')+'</select></label></div>'+
    '<label class="stack">実戦名<input id="name" type="text" value="'+html(s.name)+'" placeholder="例　店名・台番号"></label>'+
    '<label class="stack">メモ<textarea id="memo" rows="2" placeholder="気づいたこと">'+html(s.memo)+'</textarea></label>'+
    '<p class="small">確認した設定は集計にだけ使用します。推測中は未確認のままにしてください。</p>'+
    act('archive',icon('save')+'履歴に保存して次の実戦へ','btn full primary')+
    '<div class="grid smallgap">'+act('csv',icon('download')+'今回のCSV')+act('reset','カウントをリセット','btn danger')+'</div>';
  if(old.length){
    out+='<details><summary>旧報酬「200」の記録</summary><p>旧版の200は新しい300とは分けてあります。</p>'+
      old.map(([id,n])=>'<div class="line"><span>'+LEGACY[id][0]+'</span>'+n+'回</div>').join('')+act('convert','200を300に移す')+'</details>';
  }
  out+='<h3>履歴（'+db.history.length+'件）</h3>';
  if(!db.history.length)out+='<p>実戦を保存すると、ここに表示されます。</p>';
  else {
    out+='<div class="grid smallgap">'+act('compare',icon('compare')+'設定別に比較')+act('csvAll',icon('download')+'全履歴CSV')+'</div>';
    db.history.forEach((a,i)=>{
      const r=predict(a);
      out+='<details><summary>'+html(a.date)+'　'+html(a.name||fmt(a.counts.NC3)+' G')+'　'+(a.confirmed?'設定'+a.confirmed:'未確認')+'</summary><p>'+html(a.memo)+'</p><p>'+fmt(a.counts.NC3)+' G　推測4以上 '+html(percent(r.high))+'</p>'+
        '<div class="buttons">'+act('resume','再開','btn','data-index="'+i+'"')+act('oneCsv','CSV','btn','data-index="'+i+'"')+act('remove','削除','btn danger','data-index="'+i+'"')+'</div></details>';
    });
  }
  out+='<h3>バックアップ</h3><p class="small">現在の入力と履歴をまとめてJSONに保存します。旧版のJSONも読み込めます。</p>'+
    '<div class="grid smallgap">'+act('backup',icon('download')+'JSON保存')+act('restore','JSON読込')+'</div>';
  show('保存・履歴',out);
}
let compareId=recordRows[0].id;
function compare(){
  let row;
  let opt='';
  for(const g of compareGroups){
    const found=g.rows.find(r=>r.id===compareId);
    if(found)row={...found,group:g.title,tab:g.tab};
    const opts=g.rows.map(r=>option(r.id,g.title+' / '+r.label,compareId)).join('');
    opt+='<optgroup label="'+g.title+'">'+opts+'</optgroup>';
  }
  const results=[...SIX,0].map(setting=>{
    const a=aggregate(db.history.filter(r=>r.confirmed===setting),row);
    return {setting,...a};
  });
  const rows=results.map(({setting,n,k,samples})=>'<tr><th>'+(setting?'設定'+setting:'未確認')+'</th><td>'+samples+'</td><td>'+fmt(k)+' / '+fmt(n)+'</td><td>'+html(ratio(n,k))+'</td></tr>').join('');
  const note=row.win?'当選回数 ÷ 試行回数':row.tab==='報酬'?'同じ相手・回数の報酬内での割合です。漁夫あり・なしの2項目は別の合計を使います。':row.tab==='対戦相手'?'同じ回数の全対戦相手を分母にします。':'同じ弾痕数のパターン合計を分母にします。';
  const bad=results.reduce((n,x)=>n+x.bad,0);
  show('設定別のデータ比較','<p>保存した履歴を、手入力で確認した設定ごとに集計します。推測値は分類に使いません。</p>'+
    '<label class="stack">比較する項目<select id="compareId">'+opt+'</select></label>'+
    '<p>'+html(row.group)+'・'+html(row.label)+'</p><table><thead><tr><th>設定</th><th>実戦数</th><th>回数 / 分母</th><th>割合</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<p>'+note+' 分母が0の実戦は除きます。'+(bad?'試行超過の'+bad+'件も除外しました。':'')+'</p>'+
    (!db.history.length?'<p>履歴がまだありません。現在の入力を履歴に保存すると、比較できます。</p>':'')+
    act('manage',icon('folder')+'保存・履歴へ','btn full'));
}
