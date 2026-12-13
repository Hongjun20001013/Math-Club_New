/* Exact intersections for the two-line lesson activity. */
(() => {
  'use strict';
  const fail = message => { throw new Error(message); };
  const abs = x => x < 0n ? -x : x;
  function ratio(n, d = 1n) {
    if (!d) fail('Division by zero is undefined.');
    if (d < 0n) { n = -n; d = -d; }
    let a = abs(n), b = d;
    while (b) [a,b] = [b, a%b];
    n /= a; d /= a;
    if (abs(n).toString().length > 100 || d.toString().length > 100) return null;
    return { n, d };
  }
  const numeric = f => Number(f.n) / Number(f.d);
  const fracText = f => f.d === 1n ? String(f.n) : f.n + '/' + f.d;
  const fracTex = f => f.d === 1n ? String(f.n) : (f.n < 0n ? '-' : '')+'\\frac{'+abs(f.n)+'}{'+f.d+'}';
  const printable = s => String(s).replace(/-/g,'−');
  const decimal = n => String(Number(n.toPrecision(12))).replace('e','E');
  // Four decimal places are read as integers on a common scale. This keeps
  // parallel and coincident lines distinct even with fractional coefficients.
  function lines(input) {
    if (input.length!==4 || input.some(s=>!/^[-+]?(?:\d+(?:\.\d{0,4})?|\.\d{1,4})$/.test(String(s)) || Math.abs(+s)>999))
      fail('Use values from −999 to 999 with up to four decimal places.');
    const [a,b,c,d]=input.map(x=>BigInt(Math.round(+x*10000)));
    if(a===c)return {kind:b===d?'all':'none'};
    const x=ratio(d-b,a-c),y=ratio(a*x.n+b*x.d,10000n*x.d);
    return {kind:'one',x,y};
  }
  window.NpCalculatorMath={lines,decimal,numeric,fracTex,fracText,printable};
})();
