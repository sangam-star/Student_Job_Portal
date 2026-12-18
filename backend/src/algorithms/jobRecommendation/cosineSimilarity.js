/**
 * Sparse Cosine Similarity for TF-IDF feature vectors (Map<string, number>).
 * Safely handles zero vectors and empty inputs.
 */

/**
 * Compute L2 norm of a sparse vector.
 * @param {Map<string, number>} vec
 * @returns {number}
 */
function vectorNorm(vec) {
  if (!vec || vec.size === 0) return 0;
  let sumSq = 0;
  for (const val of vec.values()) {
    sumSq += val * val;
  }
  return Math.sqrt(sumSq);
}

/**
 * Compute cosine similarity in range [0, 1] between two sparse vectors.
 * Returns 0 if either vector is empty or has zero magnitude.
 * @param {Map<string, number>} vecA
 * @param {Map<string, number>} vecB
 * @returns {number}
 */
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.size === 0 || vecB.size === 0) {
    return 0;
  }

  let dot = 0;
  const [smaller, larger] = vecA.size <= vecB.size ? [vecA, vecB] : [vecB, vecA];
  for (const [term, valA] of smaller.entries()) {
    const valB = larger.get(term);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }

  if (dot === 0) return 0;

  const normA = vectorNorm(vecA);
  const normB = vectorNorm(vecB);
  if (normA === 0 || normB === 0) return 0;

  const similarity = dot / (normA * normB);
  return Math.max(0, Math.min(1, similarity));
}

module.exports = {
  vectorNorm,
  cosineSimilarity,
};
