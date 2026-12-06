export function preferReviewedTranslation({ manual, curated, automatic }) {
  return [manual, curated, automatic].find(value => typeof value === 'string' && value.trim()) || '';
}
