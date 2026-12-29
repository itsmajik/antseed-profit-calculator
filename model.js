// Rates are in USD per million tokens. Volumes are in millions of tokens.
function calculate({ revenue, fee, hosting, mix, buy, sell }) {
  const values = [revenue, fee, hosting, ...mix, ...buy, ...sell];
  if (values.some(n => !Number.isFinite(n) || n < 0) || fee > 100)
    throw Error('Use non-negative numbers and a fee of at most 100%.');
  if (Math.abs(mix.reduce((a,b) => a+b, 0) - 100) > 1e-8)
    throw Error('Token shares must add up to 100%.');
  const weighted = rates => rates.reduce((sum, rate, i) => sum + rate * mix[i] / 100, 0);
  const average = weighted(sell);
  if (!average) throw Error('Enter a selling price for at least one active token type.');
  const volume = revenue / average;
  const cost = volume * weighted(buy);
  const fees = revenue * fee / 100;
  const contribution = 1 - fee / 100 - weighted(buy) / average;
  const profit = revenue * contribution - hosting;
  const breakEven = contribution > 1e-12 ? hosting / contribution :
    (!hosting && Math.abs(contribution) < 1e-12 ? 0 : null);
  return { revenue, cost, fees, hosting, profit, volume, breakEven,
    margin: revenue ? 100 * profit / revenue : null };
}

// Smallest whole discount that covers each variable cost before hosting.
function discountFloor({sell, fee}, reference) {
  if (reference.some(n => !Number.isFinite(n) || n < 0) || !reference.some(n => n > 0))
    throw Error('Enter reference prices with at least one positive rate.');
  const required = reference.map((rate, i) => rate ? 100 - sell[i] * (100-fee) / rate : 0);
  return Math.max(0, Math.ceil(Math.max(...required) - 1e-10));
}

if (typeof module !== 'undefined') module.exports = {calculate, discountFloor};
