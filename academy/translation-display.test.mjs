import assert from 'node:assert/strict';
import test from 'node:test';
import { preferReviewedTranslation } from './translation-display.mjs';
import { beginnerBlocks } from './beginner-help.js';

test('manual lesson translations take precedence over curated and automatic copies', () => {
  assert.equal(preferReviewedTranslation({manual:'مدير',curated:'مراجع',automatic:'آلي'}),'مدير');
});

test('curated learner translations take precedence over automatic copies', () => {
  assert.equal(preferReviewedTranslation({curated:'ترجمة سليمة',automatic:'ترجمة مشوهة'}),'ترجمة سليمة');
});

test('unreviewed automatic copy is withheld from learners', () => {
  assert.equal(preferReviewedTranslation({manual:' ',curated:'',automatic:'نص آلي'}),'');
  assert.equal(preferReviewedTranslation({manual:'',curated:'',automatic:''}),'');
});

test('first adult reading lesson has curated explanations for the board and both audio letters', () => {
  const blocks=beginnerBlocks['ar-adult-01-u01-l01'];
  for(const id of ['show','listen-ba','listen-ta']) assert.equal(blocks[id].length,5,id);
  assert.match(blocks['listen-ba'][0],/bāʾ with fatḥa/);
  assert.match(blocks['listen-ta'][0],/tāʾ with fatḥa/);
});
