/* SAHAYSETU telemedicine ingredient reference catalogue adapter.
 * Ingredient-level reference only: never exact-product approval or prescribing advice.
 * Catalog data is versioned/static and loaded from the same-origin JSON asset.
 */
(function (global) {
  'use strict';
  const CATALOG_URL = '/data/telemedicine-medicine-catalogue-v1.json';
  let cataloguePromise;
  const safeText = value => String(value ?? '');
  const normalize = value => safeText(value).normalize('NFKD').toLowerCase().trim();
  const colourOf = record => {
    const label = normalize(record.telemedicine_colour);
    if (label.includes('red') || record.pathway_code === 'PROHIBITED') return 'RED';
    if (label.includes('green') && ['O', 'A', 'B'].includes(record.pathway_code)) return 'GREEN';
    return 'AMBER';
  };
  async function loadCatalogue() {
    if (!cataloguePromise) cataloguePromise = fetch(CATALOG_URL, { cache: 'no-cache', credentials: 'same-origin' })
      .then(response => {
        if (!response.ok) throw new Error('Telemedicine medicine reference catalogue is not installed.');
        return response.json();
      }).then(payload => {
        if (!payload || !Array.isArray(payload.medicines) || payload.medicines.length < 1)
          throw new Error('Medicine reference catalogue is empty or invalid.');
        return payload.medicines.map(record => ({
          ...record,
          displayColour: colourOf(record),
          searchKey: normalize([record.generic_ingredient, record.therapeutic_category,
            record.pathway_code, record.consultation_conditions].join(' '))
        }));
      }).catch(error => { cataloguePromise = null; throw error; });
    return cataloguePromise;
  }
  async function search(query, limit = 12) {
    const q = normalize(query);
    if (q.length < 2) return [];
    const records = await loadCatalogue();
    return records.filter(record => record.searchKey.includes(q))
      .sort((a, b) => {
        const an = normalize(a.generic_ingredient), bn = normalize(b.generic_ingredient);
        return Number(!an.startsWith(q)) - Number(!bn.startsWith(q)) || an.localeCompare(bn);
      }).slice(0, Math.max(1, Math.min(30, Number(limit) || 12)));
  }
  function renderReference(record) {
    const colour = record.displayColour || colourOf(record);
    const title = safeText(record.generic_ingredient);
    const conditions = safeText(record.consultation_conditions);
    const pathway = safeText(record.pathway_code || 'UNMAPPED');
    const colourLabel = colour === 'GREEN' ? 'Green Â· pathway reference, conditional'
      : colour === 'RED' ? 'Red Â· source marked prohibited; verify exact product/current law'
      : 'Amber Â· unmapped / review required';
    return { title, colour, colourLabel, pathway, conditions,
      disclaimer: 'Ingredient-level reference only. Exact product, strength, form, route, legal schedule and consultation context require independent verification by the RMP. This catalogue does not approve or recommend prescribing.' };
  }
  global.SahaySetuTelemedicineCatalogue = Object.freeze({ loadCatalogue, search, renderReference, version: '1.0-preliminary-expanded' });
})(window);
