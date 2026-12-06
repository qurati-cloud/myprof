export function preferReviewedTranslation({ manual, curated, automatic }) {
  // Machine output stays available to editors for review, but is not learner-facing
  // until it has been explicitly approved as manual or replaced by curated copy.
  return [manual, curated].find(value => typeof value === 'string' && value.trim()) || '';
}
