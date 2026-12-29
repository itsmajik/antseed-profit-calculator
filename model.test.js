const test = require('node:test');
const assert = require('node:assert/strict');
const {calculate,discountFloor} = require('./model.js');
const sample = {revenue:1000, hosting:10, fee:4, buy:[.10,.02,.40], sell:[.15,.03,.60], mix:[60,20,20]};
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, a+' vs '+b);
test('sample and break-even', () => {
  const r = calculate(sample);
  near(r.cost,2000/3);
  near(r.profit,850/3);
  near(r.margin,85/3);
  near(calculate({...sample,revenue:r.breakEven}).profit,0);
});
test('cached input counted once', () => {
  const r = calculate({...sample,mix:[0,100,0],revenue:30,buy:[100,.01,100]});
  near(r.volume,1000);
  near(r.cost,10);
  near(r.profit,8.8);
});
test('loss, no sales, no variable margin', () => {
  assert.equal(calculate({...sample,revenue:0}).margin,null);
  assert.equal(calculate({...sample,revenue:0}).profit,-10);
  assert.equal(calculate({...sample,fee:100}).breakEven,null);
  assert.equal(calculate({...sample,buy:sample.sell,fee:0}).breakEven,null);
  assert.equal(calculate({...sample,hosting:0}).breakEven,0);
});
test('invalid mix, prices and fees', () => {
  for (const change of [{mix:[20,20,20]},{sell:[0,0,0]},{fee:101},{hosting:-1},{revenue:NaN}])
    assert.throws(()=>calculate({...sample,...change}));
});
test('whole discount protects the most expensive class relative to sale proceeds', ()=>{
  assert.equal(discountFloor(sample,[1,.10,4]),86);
  assert.equal(discountFloor(sample,[1,1,1]),98);
  assert.equal(discountFloor(sample,[.10,0,.20]),0);
  assert.equal(discountFloor({...sample,sell:[0,.03,.60]},[1,1,1]),100);
  assert.throws(()=>discountFloor(sample,[0,0,0]));
});
