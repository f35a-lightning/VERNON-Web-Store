/* ==========================================================================
   VERNON — Product Catalog Registry (Single Source of Truth)
   File: js/data/products.js
   Loads on: all 6 pages (index, catalog, brands, product, login, checkout)
   Reads:    window.FEATURED_PRODUCTS, window.GENERATED_PRODUCTS
   Provides: window.PRODUCTS (full merged catalog consumed by all pages)
   ========================================================================== */
(() => {
  'use strict';

  /* --- 1. Merge Hand-Crafted & Generated Catalog --- */
  // Featured UNIQLO shirts appear first, followed by deterministic catalog items.
  window.PRODUCTS = [
    ...(window.FEATURED_PRODUCTS || []),
    ...(window.GENERATED_PRODUCTS || []),
  ];
})();
