import test from 'node:test';import assert from 'node:assert/strict';import{compareTrial}from './trial-report.mjs';
const b={skill:'reading',scaleId:'a',score:.25,reviewed:true};
test('actual improvement',()=>assert.equal(compareTrial([b],[{...b,score:.75}])[0].changePercentagePoints,50));
test('different scales excluded',()=>assert.deepEqual(compareTrial([b],[{...b,scaleId:'b'}]),[]));
test('unreviewed excluded',()=>assert.deepEqual(compareTrial([b],[{...b,reviewed:false}]),[]));
test('decline shown honestly',()=>assert.equal(compareTrial([b],[{...b,score:0}])[0].changePercentagePoints,-25));
