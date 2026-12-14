// node --test tests/test_sat_u1_visuals.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const {runInNewContext} = require('node:vm');

const window = {};
for (const file of ['lessons','trials','see2','see3','see4','see5']) {
  const source = readFileSync(path.join(__dirname,'../static/u1_'+file+'.js'),'utf8');
  runInNewContext(source,{window});
}
const materials = JSON.parse(readFileSync(path.join(__dirname,'../data/course_materials.json'),'utf8')).materials;
const {UnitLessons,U1Scenes,U1Trials}=window;
function values(c) {
  if(c.options) return c.options.map((_,i)=>i);
  const step=c.step||1;
  assert.ok(step>0 && c.max>c.min);
  return Array.from({length:1+Math.round((c.max-c.min)/step)},(_,i)=>+(c.min+step*i).toFixed(6));
}

test('Every worked solution has a different, reachable guided prediction',()=>{
  let count=0;
  for(const [sec,trials] of Object.entries(U1Trials)){
    const material=materials.find(m=>m.section===sec && m.slug.startsWith('1-'));
    const keys=material.slides.filter(s=>s.kind==='question').map(s=>s.index);
    if(sec==='1.4') keys.push(12); // the second method on the same question
    assert.deepEqual(Object.keys(trials).map(Number),keys.sort((a,b)=>a-b));
    for(const [key,[target,prompt,choices,answer,cue,reason]] of Object.entries(trials)){
      const scene=U1Scenes[sec](Number(key),2);
      assert.ok(values(scene).includes(target),sec+'/'+key);
      assert.notEqual(target,scene.value);
      assert.ok(prompt && cue && reason && choices[answer]);
      assert.equal(new Set(choices).size,3);
      count++;
    }
  }
  assert.equal(count,40);
});

test('Every discrete state has a complete, finite illustration and a caption',()=>{
  let steps=0;
  for(const [sec,trials] of Object.entries(U1Trials)){
    const examples=Object.entries(UnitLessons[sec].pages).filter(([,p])=>p.steps).map(([k])=>k);
    for(const key of [...Object.keys(trials),...examples]){
      for(let step=0;step<3;step++){
        const scene=U1Scenes[sec](Number(key),step);
        const states=values(scene);
        assert.ok(states.includes(scene.value));
        for(const v of states){
          const {svg,note}=scene.draw(v);
          assert.match(svg,/<text /);
          assert.ok(note.trim());
          assert.doesNotMatch(svg+note,/undefined|NaN|Infinity/);
        }
        steps++;
      }
    }
  }
  assert.equal(steps,150);
});

test('Mixtures conserve salt and volume, including both misconception examples',()=>{
  const [cups,bars,check]=[0,1,2].map(i=>U1Scenes['1.3'](27,i));
  for(const v of values(cups)){
    const salt=.3+.25*v,total=3+v,pct=+(100*salt/total).toFixed(2)+'%';
    for(const s of [cups,bars,check]){
      const {alt}=s.draw(v);
      assert.ok(alt.includes(pct)&&alt.includes(+salt.toFixed(3)+' L of salt in '+ +total.toFixed(2)+' L'));
    }
    assert.equal(bars.draw(v).svg.includes('Balanced'),v===1.5);
  }
  const [v,,options,answer]=U1Trials['1.3'][27];
  assert.equal(v,.6);
  assert.equal(options[answer],'12.5%');
  assert.match(cups.draw(3).svg,/17\.5%/);
  assert.match(check.draw(1.5).svg,/15%/);
});

test('The two equality cases collapse the triangle',()=>{
  const triangle=U1Scenes['1.5'](22,2);
  for(const x of values(triangle)){
    assert.equal(triangle.draw(x).note.includes('height is zero'),x===6||x===18);
  }
});
