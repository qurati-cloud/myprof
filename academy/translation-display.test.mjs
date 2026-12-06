import assert from 'node:assert/strict';
import test from 'node:test';
import { preferReviewedTranslation } from './translation-display.mjs';

test('manual lesson translations take precedence over curated and automatic copies', () => {
  assert.equal(preferReviewedTranslation({manual:'مدير',curated:'مراجع',automatic:'آلي'}),'مدير');
});

test('curated learner translations take precedence over automatic copies', () => {
  assert.equal(preferReviewedTranslation({curated:'ترجمة سليمة',automatic:'ترجمة مشوهة'}),'ترجمة سليمة');
});

test('automatic copy is a fallback only when no reviewed copy exists', () => {
  assert.equal(preferReviewedTranslation({manual:' ',curated:'',automatic:'نص آلي'}),'نص آلي');
  assert.equal(preferReviewedTranslation({manual:'',curated:'',automatic:''}),'');
});
