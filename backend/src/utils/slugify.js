function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function uniqueSlug(text) {
  const base = slugify(text) || 'item';
  const suffix = Math.random().toString(36).substring(2, 7);
  return `${base}-${suffix}`;
}

module.exports = { slugify, uniqueSlug };
