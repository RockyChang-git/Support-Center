/* 初篩與詳細工具的帶入契約：用正式資料逐筆驗證，不將未知ID或無效尺寸換成範例。 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readHelixInitialQuery } = require('../NCHelixDrill/app.js');
const helixData = require('../NCHelixDrill/data.js');
const helixCore = require('../NCHelixDrill/core.js');
const { readMccInitialQuery } = require('../MCCThreadMill/app.js');
const mccData = require('../MCCThreadMill/data.js');
const { readAceChamferInitialQuery } = require('../AceSpotDrill/app.js');
const { readNcChamferInitialQuery } = require('../NCSpotDrill/app.js');
const aceGeometry = require('../AceSpotDrill/chamfer-geometry.js');
const ncCore = require('../NCSpotDrill/core.js');
const query = values => '?' + new URLSearchParams(values);

test('all listed Helix cutters restore their exact source identifiers and hole requirements', () => {
  for (const tool of helixData.tools) {
    const diameter = tool.table.find(row => row.diameter > tool.dc && row.diameter >= tool.dmin && row.diameter <= tool.dmax).diameter;
    const input = {diameter, depth:10, material:'carbon025', coolant:tool.coolant, tool:tool.id};
    const parsed = readHelixInitialQuery(query(input), helixData);
    assert.deepEqual(parsed.invalid, []);
    assert.equal(parsed.values.toolId, tool.id);
    assert.equal(parsed.values.holeDiameter, String(diameter));
    assert.equal(parsed.values.holeDepth, '10');
    assert.ok(helixCore.getCandidates(helixData.tools, input).some(candidate => candidate.id === parsed.values.toolId));
  }
});

test('Helix unknown identifiers and invalid numbers stay empty instead of importing example values', () => {
  const invalid = readHelixInitialQuery('?diameter=Infinity&depth=-1&material=not-listed&coolant=mist&tool=unknown&mode=unknown', helixData);
  assert.deepEqual(new Set(invalid.invalid), new Set(['diameter','depth','material','coolant','tool','mode']));
  assert.ok(Object.values(invalid.values).every(value => value === ''));
  for (const value of ['', '0', '-0.1', 'NaN', '1e999']) assert.equal(readHelixInitialQuery(query({diameter:value}), helixData).values.holeDiameter, '');
});

test('a known Helix tool outside the requested hole range is preserved and rejected by its existing core', () => {
  const tool = helixData.tools[0];
  const parsed = readHelixInitialQuery(query({tool:tool.id, diameter:tool.dc, depth:tool.maxDepth + 1, coolant:tool.coolant}), helixData);
  assert.equal(parsed.values.toolId, tool.id);
  assert.equal(parsed.values.holeDiameter, String(tool.dc));
  assert.equal(parsed.values.holeDepth, String(tool.maxDepth + 1));
  assert.equal(helixCore.getCandidates(helixData.tools, {diameter:parsed.values.holeDiameter,depth:parsed.values.holeDepth,coolant:parsed.values.coolant}).some(item=>item.id===tool.id), false);
});

test('every actual MCC Quick Pick pairing restores the same side, standard, row and insert', () => {
  let count = 0;
  for (const row of mccData.rows) for (const insertId of row.insertIds) {
    const input = {mode:'thread',side:row.side,standard:row.standard,threadId:row.id,insertId};
    const parsed = readMccInitialQuery(query(input), mccData);
    assert.deepEqual(parsed.invalid, [], JSON.stringify(input));
    assert.deepEqual(parsed.values, input);
    count += 1;
  }
  assert.equal(count, mccData.rows.reduce((sum,row)=>sum+row.insertIds.length,0));
  assert.ok(count > 400);
});

test('MCC never substitutes another pairing for a wrong side, standard, row or insert', () => {
  const row = mccData.rows[0];
  const otherInsert = mccData.inserts.find(insert=>!row.insertIds.includes(insert.id));
  const wrongSide = readMccInitialQuery(query({threadId:row.id,side:row.side==='internal'?'external':'internal'}),mccData);
  assert.equal(wrongSide.values.threadId, '');
  assert.ok(wrongSide.invalid.includes('threadId'));
  const wrongInsert = readMccInitialQuery(query({threadId:row.id,insertId:otherInsert.id}),mccData);
  assert.equal(wrongInsert.values.insertId, '');
  assert.ok(wrongInsert.invalid.includes('insertId'));
  const missing = readMccInitialQuery('?threadId=missing&insertId=missing&standard=missing&side=missing',mccData);
  assert.ok(Object.values(missing.values).every(value=>value===''));
  assert.ok(missing.invalid.includes('threadId'));
});

test('MCC may derive omitted side and standard only from the explicitly selected original row', () => {
  const row = mccData.rows.find(item=>item.side==='external'&&item.standard!=='M');
  const parsed = readMccInitialQuery(query({threadId:row.id,insertId:row.insertIds[0]}),mccData);
  assert.deepEqual(parsed.invalid, []);
  assert.equal(parsed.values.side,row.side); assert.equal(parsed.values.standard,row.standard);
});

test('ACE and NC preserve exact positive chamfer sizes and each whitelisted contact reference', () => {
  for (const reference of ['upper','middle','lower']) {
    assert.deepEqual(readAceChamferInitialQuery(query({chamferC:0.275,contactReference:reference})).values,{chamferC:'0.275',contactReference:reference});
    assert.deepEqual(readNcChamferInitialQuery(query({chamferWidth:0.275,contactReference:reference})).values,{chamferWidth:'0.275',contactReference:reference});
  }
});

test('invalid chamfer inputs do not become a valid default width or reference', () => {
  for(const value of ['', '0', '-1', 'NaN', 'Infinity']) {
    assert.equal(readAceChamferInitialQuery(query({chamferC:value})).values.chamferC,'');
    assert.equal(readNcChamferInitialQuery(query({chamferWidth:value})).values.chamferWidth,'');
  }
  for (const read of [readAceChamferInitialQuery,readNcChamferInitialQuery]) {
    assert.equal(read('?contactReference=unsupported').values.contactReference,'');
    assert.deepEqual(read('?contactReference=unsupported').invalid,['contactReference']);
  }
});

test('oversize chamfers are handed unchanged to the original geometry validation', () => {
  const ace = readAceChamferInitialQuery('?chamferC=100&contactReference=upper').values;
  assert.equal(ace.chamferC,'100');
  assert.equal(aceGeometry.calculateChamfer({size:'SI10',angle:90,c:Number(ace.chamferC),diameter:8,reference:ace.contactReference,datum:'actual'}).valid,false);
  const nc = readNcChamferInitialQuery('?chamferWidth=100&contactReference=upper').values;
  assert.equal(nc.chamferWidth,'100');
  assert.equal(ncCore.calculate({operation:'chamfering',angle:90,diameter:6,vc:100,feed:.05,width:nc.chamferWidth,reference:nc.contactReference,datum:'theoretical',maxDiameter:10,minDiameter:2,minClearance:0,vcRange:[50,150],feedRange:[.02,.1]}).valid,false);
});

test('no handoff parameters leave every existing product example unchanged', () => {
  for(const search of ['', '?lang=en', '?unrelated=value']) {
    assert.equal(readHelixInitialQuery(search,helixData).present,false);
    assert.equal(readMccInitialQuery(search,mccData).present,false);
    assert.equal(readAceChamferInitialQuery(search).present,false);
    assert.equal(readNcChamferInitialQuery(search).present,false);
  }
});
