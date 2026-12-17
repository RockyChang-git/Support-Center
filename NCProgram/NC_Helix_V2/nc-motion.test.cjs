// 比較 V1.0 產生器、CNC GCode Tools 及 V2.0 Beta 的工序與去料結果。
// 在專案根目錄執行 node NCProgram/NC_Helix_V2/nc-motion.test.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { StockSimulator } = require('./vendor/cnc-gcode-tools/stock-sim.js');

const fields = {};
const get = id => fields[id] ??= {value:'', classList:{ remove(){}, add(){} }};
const ctx = vm.createContext({
  document:{ getElementById:get },
  getSelectedPartNo:() => '00-99321-010-1320',
  alert:message => assert.fail(message),
  LangCtl:{ get:(_, fallback) => fallback },
  window:{}
});
for (const file of [
  '../NC_Helix/src/data/tool-data.js',
  '../NC_Helix/src/services/gcode-generator.js',
  'vendor/cnc-gcode-tools/parser.js',
  'nc-motion.js'
]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), ctx, {filename:file});
}
const {build, maxTurns} = ctx.window.HelixMotion;
const settings = {x:-15.75, y:38.5, surface:5, safe:25, toolNumber:99, feed:555.52};
const values = {
  x:settings.x, y:settings.y, zsurface:settings.surface, zsafe:settings.safe,
  toolNo:settings.toolNumber, vf:settings.feed, toolDiameter:11, vc:120, n:3472, z:2, fz:0.08,
  machiningDia1:13, depthDia1:12, pitch1:1.4,
  machiningDia2:17, depthDia2:3, pitch2:0.9,
  machiningDia3:17, depthDia3:6, pitch3:0.7, preBore3:13
};
for (const [id, val] of Object.entries(values)) get(id).value = String(val);
function geo(i) {
  const diameter = values['machiningDia'+i], depth = values['depthDia'+i];
  const turns = Math.ceil(depth/values['pitch'+i]);
  return {diameter, depth, turns, series:'99321', dc:11, radius:(diameter - 11)/2, actualPitch:depth/turns};
}
function near(a, b) { assert.ok(Math.abs(a-b) < 1e-8, a + ' ≠ ' + b); }
for (const mode of ['Mode1', 'Mode2', 'Mode3']) {
  ctx.currentMode = ctx.window.currentMode = mode;
  ctx.calculateGCode();
  for (const pass of mode === 'Mode2' ? [1,2] : [1]) {
    const geometry = geo(mode === 'Mode3' ? 3 : pass);
    const args = { ...settings, mode, pass, geometry };
    const code = get('result').value;
    const motion = build({...args, code});
    const { sample, segments, lines, progressAt } = motion;
    assert.ok(motion.fromCode);
    assert.equal(lines.join('\n'), code);
    assert.ok(!build({...args, code, x:42}).fromCode);
    assert.ok(!build({...args, code, geometry:{...geometry,series:'99323'}}).fromCode);
    assert.equal(build(args).segments.length, segments.length);
    near(sample(0).x, 0);
    near(sample(0).y, 0);
    near(sample(0).z, 2);
    near(sample(1).z, 20);
    assert.equal(sample(1).phase, 'retract');
    assert.ok(segments.find(s=>s.phase==='helix').end.y > 0); // G03 逆時針
    assert.equal(segments[segments.length-1].type, 'rapid');
    assert.equal(segments.filter(s=>s.phase==='center').length, 1);
    assert.equal(new Set(segments.filter(s=>s.phase==='helix').map(s=>s.lineNum)).size, geometry.turns);
    for(const s of segments) {
      assert.equal(s.toolNumber, 99);
      const start = sample(progressAt(s.lineNum));
      assert.equal(start.lineNum, s.lineNum);
      if (s.phase === 'helix' || s.phase === 'finish') {
        assert.match(lines[s.lineNum], /^G03 I/);
        near(Math.hypot(s.end.x, s.end.y), geometry.radius);
        if (s.phase === 'finish') near(s.end.z, -geometry.depth);
      }
    }
    const sim = new StockSimulator({xmin:-15,xmax:15,ymin:-15,ymax:15,zmin:-15,zmax:0},
      new Map([[99,{shape:'flat',diameter:11}]]), {maxCells:10000});
    sim.setSegments(segments);
    sim.advanceTo(segments.length);
    assert.equal(Math.min(...sim.heights), -geometry.depth);
    sim.advanceTo(0);
    assert.equal(Math.min(...sim.heights), 0);
    console.log('OK', mode, pass, segments.length, 'segments');
  }
}
assert.equal(build({geometry:{...geo(1),turns:maxTurns+1}}), null);
