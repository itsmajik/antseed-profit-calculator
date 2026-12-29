'use strict';
const $ = id => document.getElementById(id);
const types = ['Input','Cached input','Output'];
const colors = ['#7158ef','#40bdb3','#ffad60','#b7bfd2','#20b58a'];
const periods = {Day:12/365, Month:1, Year:12};
const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const usd = value => value == null ? '—' : money.format(Math.abs(value) < .005 ? 0 : value);
const percent = n => n == null ? '—' : (Math.abs(n)<.005 ? 0 : n).toFixed(2)+'%';
const dot = i => '<i class="dot" style="background:'+colors[i]+'"></i>';
const tabs = [...document.querySelectorAll('[data-period]')];
let period = 'Month', saved = null, result, timer;

function input(id, label, value, suffix=false) {
  return '<div class="field">'+(suffix?'':'<span>$</span>')+
    '<input aria-label="'+label+'" inputmode="decimal" id="'+id+'" value="'+value+'">'+
    (suffix?'<span>%</span>':'')+'</div>';
}
types.forEach((type,i) => {
  $('pricing').insertAdjacentHTML('beforeend','<div class="type">'+dot(i)+type+'</div>'+
    input('buy'+i,type+' buy price',['0.10','0.02','0.40'][i])+
    input('sell'+i,type+' sell price',['0.15','0.03','0.60'][i])+
    input('mix'+i,type+' share',[60,20,20][i],true));
  $('refs').insertAdjacentHTML('beforeend','<div><label for="ref'+i+'">'+type+'</label>'+
    input('ref'+i,type+' reference price','')+'</div>');
});

for(let i=0;i<42;i++){
  const path = document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d','M 0 170 C 180 '+(40+i*5)+' 260 '+(270-i*4.8)+' 382 '+(142+i*1.6)+
    ' S 515 '+(28+i*3.1)+' 600 '+(47+i*3.4));
  path.setAttribute('opacity', .68-i*.012);
  $('waves').append(path);
}

const fields = [...document.querySelectorAll('input[inputmode]')];
const defaults = fields.map(f => f.value);
const snapshot = () => fields.map(f => f.value);
const write = values => fields.forEach((f,i) => f.value = values[i]);
const decimal = /^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;
function read(id) {
  const field = $(id);
  const text = field.value.trim();
  const n = decimal.test(text) ? Number(text.replace(',','.')) : NaN;
  const max = id==='fee' || id.startsWith('mix') ? 100 : 1e12;
  const valid = Number.isFinite(n) && n <= max && (n === 0 || n >= 1e-12);
  field.setAttribute('aria-invalid', !valid && !(id.startsWith('ref') && !text));
  return valid ? n : NaN;
}
const triplet = key => types.map((_,i)=>read(key+i));
function bar(id, amounts, palette) {
  const el = $(id);
  el.replaceChildren();
  amounts.forEach((amount,i) => {
    if (!(amount>0)) return;
    const block = document.createElement('i');
    block.style.flexGrow = amount;
    block.style.background = colors[palette[i]];
    el.append(block);
  });
}
function notify(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(()=> $('toast').hidden = true, 2800);
}
function showDiscount(data) {
  $('floor').textContent = '—';
  try {
    if (!result) throw Error('Correct the main inputs first.');
    const floor = discountFloor(data,triplet('ref'));
    $('floor').textContent = floor+'%';
    $('discountNote').textContent = (floor===100 ? 'Only free supply would work at whole percentages. ' : '')+
      'Rounded up to cover purchases and fees for each token type, even those with 0% mix. Assumes the same discount on all three rates. Excludes fixed costs. Recheck if reference prices change.';
  } catch(e) { $('discountNote').textContent = e.message; }
}
function compare() {
  $('comparison').hidden = !saved;
  $('compareBtn').textContent = saved ? 'View comparison' : 'Compare scenarios';
  $('compareBtn').insertAdjacentHTML('afterbegin','<svg><use href="#compare"/></svg>');
  if (!saved) return;
  const rows = [['Revenue','revenue'],['Token cost','cost'],['Antseed fee','fees'],['Fixed costs','hosting'],
    ['Net profit','profit'],['Margin','margin'],['Break-even','breakEven']];
  $('table').innerHTML = '<div><span>Monthly</span><b>Saved</b><b>Current</b></div>'+rows.map(([title,key])=>{
    const format = key==='margin' ? percent : usd;
    return '<div><span>'+title+'</span><b>'+format(saved.result[key])+'</b><b>'+format(result?.[key])+'</b></div>';
  }).join('');
}
function update() {
  const data = {revenue:read('revenue'), fee:read('fee'), hosting:read('hosting'),
    mix:triplet('mix'), buy:triplet('buy'), sell:triplet('sell')};
  const total = data.mix.reduce((a,b)=>a+b,0);
  $('slider').value = data.revenue || 0;
  $('slider').style.setProperty('--pct', $('slider').value/100+'%');
  $('total').textContent = isFinite(total) ? +total.toFixed(6)+'%' : '—';
  $('total').classList.toggle('negative',!(Math.abs(total-100)<1e-8));
  bar('mixbar',data.mix,[0,1,2]);
  result = null;
  try {
    result = calculate(data);
    $('error').hidden = true;
  } catch(e) {
    $('error').textContent = e.message;
    $('error').hidden = false;
  }
  showDiscount(data);
  compare();
  $('share').disabled = !result;
  $('compareBtn').disabled = !result && !saved;
  tabs.forEach(b=>b.setAttribute('aria-pressed', b.dataset.period===period));
  $('periodTitle').textContent = {Month:'Monthly',Day:'Daily',Year:'Yearly'}[period];
  const k = periods[period];
  const amount = key => result?.[key] == null ? '—' : usd(result[key]*k);
  $('profit').textContent = $('net').textContent = amount('profit');
  $('profit').classList.toggle('long',$('profit').textContent.length > 10);
  $('net').classList.toggle('negative',result?.profit<0);
  $('margin').classList.toggle('loss',result?.profit<0);
  $('margin').innerHTML = !result ? 'Check inputs' : result.margin == null ? 'No revenue' :
    '<svg><use href="#arrow"/></svg>'+percent(result.margin)+' margin';
  $('breakeven').textContent = result && result.breakEven===null ? 'Unreachable' : amount('breakEven');
  $('volume').textContent = !result ? '—' : new Intl.NumberFormat('en-US',
    {notation:'compact',maximumFractionDigits:2}).format(result.volume*k*1e6);
  $('gross').textContent = amount('revenue');
  const costs = [['Token purchases','cost',0],['Antseed fee','fees',2],['VPS & fixed costs','hosting',3]];
  $('lines').innerHTML = costs.map(([name,key,i])=>'<div class="row"><span>'+dot(i)+name+
    '</span><strong>'+amount(key)+'</strong></div>').join('');
  bar('allocation',result ? [result.cost,result.fees,result.hosting,Math.max(0,result.profit)] : [],[0,2,3,4]);
  const loss = result && result.profit < -1e-9;
  const underwater = result && data.buy.some((price,i)=>price > data.sell[i]*(1-data.fee/100)+1e-12);
  $('warning').hidden = !(loss || underwater);
  $('warning').textContent = loss ? 'Costs exceed revenue. The bar shows the split of expenses.' :
    'At least one token type loses money after fees. A different token mix may reduce your profit.';
}
function restoreLink() {
  period = 'Month';
  write(defaults);
  if(location.hash.startsWith('#v1=')) {
    const [unit,...values] = location.hash.slice(4).split('_');
    if(Object.hasOwn(periods,unit) && values.length===fields.length &&
      values.every(v=>v.length<=32 && (v==='' || decimal.test(v)))) {
      period=unit;
      write(values);
      document.querySelector("details").open = values.slice(-3).some(Boolean);
    } else notify('Invalid link. Showing the example instead.');
  }
  update();
}
function edit() {
  if(location.hash) history.replaceState(null,'',location.pathname+location.search);
  update();
}
fields.forEach(f=>f.addEventListener('input',edit));
$('slider').oninput = ()=>{ $('revenue').value=$('slider').value; edit(); };
tabs.forEach(b=>b.onclick=()=>{ period=b.dataset.period; edit(); });
$('help').onclick = $('method').onclick = ()=>$('guide').showModal();
$('resetBtn').onclick = ()=>{write(defaults); period='Month'; saved=null; edit(); notify('Example restored');};
$('compareBtn').onclick = ()=>{
  if(!saved) {
    saved={values:snapshot(),result};
    compare();
  }
  $('comparison').scrollIntoView({block:'nearest'});
};
$('clear').onclick = ()=>{ saved=null;compare(); };
$('restore').onclick = ()=>{write(saved.values);edit();$('revenue').focus();};
$('share').onclick = async ()=>{
  const values = snapshot().map(v=>v.trim().replace(',','.'));
  if(values.some(v=>v.length>32 || (v && !decimal.test(v)))) return notify('Check your numbers before sharing.');
  const url = location.href.split('#')[0]+'#v1='+[period,...values].join('_');
  try {
    await navigator.clipboard.writeText(url);
    notify('Scenario link copied');
  } catch {
    $('url').value=url;
    $('fallback').showModal();
    $('url').select();
  }
};
window.addEventListener('hashchange',restoreLink);
restoreLink();
