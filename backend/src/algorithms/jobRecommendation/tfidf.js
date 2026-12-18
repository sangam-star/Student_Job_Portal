/**
 * Text preprocessing & TF-IDF vectorization from scratch.
 * Transparent, deterministic implementation for Content-Based Job Recommendation.
 */

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'have',
  'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'to', 'was', 'were',
  'will', 'with', 'we', 'you', 'your', 'our', 'this', 'they', 'their', 'such',
  'can', 'may', 'must', 'should', 'using', 'used', 'work', 'working', 'looking',
  'candidate', 'role', 'position', 'team', 'company', 'ability', 'strong', 'good',
  'knowledge', 'understanding', 'skills', 'skill', 'experience', 'requirements',
]);

/**
 * Normalize and tokenize text into meaningful lowercase tokens.
 * Preserves common technical terms (e.g., c++, c#, node.js, next.js).
 * @param {string} text
 * @returns {string[]}
 */
function preprocessText(text) {
  if (!text || typeof text !== 'string') return [];

  const normalized = text
    .toLowerCase()
    .replace(/c\+\+/g, ' cplusplus ')
    .replace(/c#/g, ' csharp ')
    .replace(/\.net/g, ' dotnet ')
    .replace(/node\.js/g, ' nodejs ')
    .replace(/next\.js/g, ' nextjs ')
    .replace(/react\.js/g, ' react ')
    .replace(/vue\.js/g, ' vue ')
    .replace(/[^a-z0-9\s]/g, ' ');

  return normalized
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

/**
 * Compute normalized Term Frequency (TF) map for a token array.
 * Uses relative frequency: count(t) / totalTokens.
 * @param {string[]} tokens
 * @returns {Map<string, number>}
 */
function computeTF(tokens) {
  const tf = new Map();
  if (!tokens || tokens.length === 0) return tf;

  for (const token of tokens) {
    tf.set(token, (tf.get(token) || 0) + 1);
  }
  const total = tokens.length;
  for (const [term, count] of tf.entries()) {
    tf.set(term, count / total);
  }
  return tf;
}

/**
 * Compute smoothed Inverse Document Frequency (IDF) across a corpus of token arrays.
 * Formula: IDF(t) = ln((N + 1) / (df(t) + 1)) + 1
 * Smooth IDF avoids zero weights in small corpora.
 * @param {string[][]} corpusTokens
 * @returns {Map<string, number>}
 */
function computeIDF(corpusTokens) {
  const idf = new Map();
  const N = corpusTokens.length;
  if (N === 0) return idf;

  const docFreq = new Map();
  for (const tokens of corpusTokens) {
    const uniqueTerms = new Set(tokens);
    for (const term of uniqueTerms) {
      docFreq.set(term, (docFreq.get(term) || 0) + 1);
    }
  }

  for (const [term, df] of docFreq.entries()) {
    idf.set(term, Math.log((N + 1) / (df + 1)) + 1);
  }
  return idf;
}

/**
 * Build a sparse TF-IDF vector (Map<term, weight>) for a document given corpus IDF.
 * @param {string[]} tokens
 * @param {Map<string, number>} idfMap
 * @returns {Map<string, number>}
 */
function buildTfIdfVector(tokens, idfMap) {
  const vector = new Map();
  if (!tokens || tokens.length === 0) return vector;

  const tf = computeTF(tokens);
  for (const [term, tfVal] of tf.entries()) {
    const idfVal = idfMap.get(term) || 1;
    vector.set(term, tfVal * idfVal);
  }
  return vector;
}

module.exports = {
  STOP_WORDS,
  preprocessText,
  computeTF,
  computeIDF,
  buildTfIdfVector,
};
