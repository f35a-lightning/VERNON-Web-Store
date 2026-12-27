# VERNON — Men's Editorial E-Commerce Storefront

A zero-dependency HTML5, CSS3, and Vanilla JavaScript men's e-commerce storefront built for Year 2 Front-End Fundamentals (CADT). It features a 90-frame scroll-scrubbed 3D entrance (with Light & Dark themes), a 2,290-item faceted catalog across 21 curated brands (with 2,290 unique stock photos), real-time colorway swatch swapping, instant relevance search, a persistent slide-out shopping bag, a member Account Dashboard with editable delivery details and order history, and a live-validated Checkout flow.

All asset paths are **relative** (no leading `/`), so the project runs identically on **GitHub Pages**, via VS Code Live Server, or by opening `index.html` directly from your folder.

---

## 1. Project Folder Map (6 Pages)

```text
VERNON_Project-Draft/
├── index.html                        # Flagship Home: 3D storefront entrance, Atelier Strip, Occasions, Trending Now & Dispatch
├── catalog.html                      # Dynamic Catalog: live facet counts, removable filter chips, sort & Load More pagination
├── brands.html                       # Brand Directory: 10 Core Anchor brand cards & filterable alphabetical A–Z index
├── product.html                      # Product Detail Page (PDP): gallery, color cards, EU/INT/US sizes, Size Guide modal & related items
├── login.html                        # Account & Sign In: tabbed Sign In / Create Account, member profile editor & Order History dashboard
├── checkout.html                     # Checkout: 2-column form + live cart summary, shipping fee toggle, validation & confirmation receipt
├── PROPOSAL.md                       # 1-page course proposal brief, 6-page site map & JavaScript feature overview
├── README.md                         # Architecture overview, script load order, 4-member ownership & demo guide
│
├── assets/
│   ├── hero-frames/                  # 90 WebP frames (frame_001.webp–frame_090.webp) for the Light Mode 3D storefront walkthrough
│   └── hero-frames-dark/             # 90 WebP frames (frame_001.webp–frame_090.webp) for the Dark Mode 3D storefront walkthrough
│
├── css/
│   ├── variables.css                 # All :root design tokens (palette, fonts, spacing, z-index scale) + Dark Mode overrides
│   ├── base.css                      # Reset, base typography, reusable buttons (.btn--dark / .btn--outline-dark) & utilities
│   ├── layout.css                    # Shared chrome: 3-zone sticky header, mega-menu, mobile drawer, search overlay, cart drawer & footer
│   ├── components.css                # Reusable UI: product cards, real-time color swatches, breadcrumbs, filter pills, chips & accordions
│   └── pages/
│       ├── storefront-hero.css       # 3D canvas stage, scroll cue, progress bar, theme toggle & reduced-motion fallback
│       ├── home.css                  # Homepage Atelier Strip, Shop by Occasion 3×2 grid, Trending Now & Trust Bar
│       ├── catalog.css               # Catalog toolbar, sticky filter sidebar, 3-column grid, Load More bar & empty state
│       ├── brands.css                # Brand Directory header, Core Anchor cards, tier filter tabs & A–Z index grid
│       ├── product.css               # PDP 2-column split, photo gallery, color cards, adaptive size controls & Size Guide modal
│       ├── login.css                 # Auth card tabs, inline errors, Client Account Dashboard, stat cards & transaction list
│       └── checkout.css              # 2-column checkout form + sticky order summary, radio cards & order confirmation box
│
└── js/
    ├── data/                         # Layer 1 — Pure data & deterministic catalog builders (no DOM access)
    │   ├── taxonomy.js               # Shared helpers (slug, money, esc, img), MENU, DEPARTMENTS, BRANDS & FILTER_SCHEMAS
    │   ├── product-images.js         # Maps all 2,290 product IDs to unique verified Unsplash & Pexels stock photo URLs
    │   ├── product-factory.js        # Color palette/tint map, size/highlight/detail builders & buildProduct()
    │   ├── featured-products.js      # 10 hand-crafted signature UNIQLO shirts (prioritized at top of window.PRODUCTS)
    │   ├── catalog-builder.js        # Deterministic generator creating 10 unique items per (brand, subcategory)
    │   └── products.js               # Single source of truth: merges FEATURED_PRODUCTS + GENERATED_PRODUCTS into window.PRODUCTS
    │
    ├── components/                   # Layer 2 — Shared interactive UI components (loaded on all 6 pages)
    │   ├── header.js                 # Light/Dark theme engine ('vernon-theme'), desktop mega-menu, mobile drawer & signed-in dot badge
    │   ├── cart.js                   # Slide-out cart drawer, localStorage ('store-cart'), delegated Quick Add & wishlist store
    │   ├── product-card.js           # Shared product card HTML renderer & real-time click/hover color swatch swapping
    │   └── search.js                 # Slide-down instant search overlay, animated SVG character, debounced search & recents
    │
    └── pages/                        # Layer 3 — Page-specific controllers (each page loads only its own script)
        ├── storefront-hero.js        # Scroll-scrubbed 90-frame 3D canvas engine, keyframe preloader & smooth click-to-enter (index.html)
        ├── home.js                   # Trending Now 4-card grid & IntersectionObserver scroll reveals (index.html)
        ├── catalog.js                # URLSearchParams state, live sidebar facet counts, filter chips, sort & Load More (catalog.html)
        ├── brands.js                 # Core Anchor cards with live item counts & filterable A–Z brand directory (brands.html)
        ├── product.js                # PDP gallery/color switcher, EU/INT/US size controls, Size Guide modal & related row (product.html)
        ├── login.js                  # Auth form validation ('vernon_accounts' / 'vernon_user'), profile updates & Order History (login.html)
        └── checkout.js               # Live order summary, shipping total toggle, validation & order saving ('vernon_orders') (checkout.html)
```

---

## 2. Script & Stylesheet Load Order

Every `<script>` uses `defer` in the `<head>` so scripts download in parallel and execute in exact dependency order:

```text
1. DATA LAYER (js/data/)
   taxonomy.js → product-images.js → product-factory.js → featured-products.js → catalog-builder.js → products.js
   Exports: window.Store, window.BRANDS, window.FILTER_SCHEMAS, window.PRODUCT_IMAGES, window.PRODUCTS (2,290 items)

2. SHARED COMPONENTS (js/components/)
   header.js → cart.js → product-card.js → search.js

3. PAGE CONTROLLERS (js/pages/)
   • index.html    → storefront-hero.js → home.js
   • catalog.html  → catalog.js
   • brands.html   → brands.js
   • product.html  → product.js
   • login.html    → login.js
   • checkout.html → checkout.js
```

### Stylesheet Load Order
1. `css/variables.css` (design tokens + dark mode overrides)
2. `css/base.css` (reset, typography, buttons, utilities)
3. `css/layout.css` (header, mega-menu, mobile drawer, search overlay, cart drawer, footer)
4. `css/components.css` (product cards, swatches, breadcrumbs, pills, chips, accordions)
5. `css/pages/<page>.css` (page-specific layout & responsive breakpoints)

---

## 3. 4-Member Team Ownership

| Team Member | Owned Pages & Core Files | Key Responsibilities |
| :--- | :--- | :--- |
| **Member 1 — Home, 3D Hero & Shared Shell** | `index.html`, `css/variables.css`, `css/base.css`, `css/layout.css`, `css/pages/home.css`, `css/pages/storefront-hero.css`, `js/components/header.js`, `js/pages/home.js`, `js/pages/storefront-hero.js` | 90-frame Light/Dark 3D canvas entrance, design tokens, unified 3-zone header/footer, mobile menu drawer & theme toggle |
| **Member 2 — Catalog, Brands & Search** | `catalog.html`, `brands.html`, `css/pages/catalog.css`, `css/pages/brands.css`, `js/data/*`, `js/pages/catalog.js`, `js/pages/brands.js`, `js/components/search.js` | 2,290-item catalog data layer, unique product image mapping, faceted URL filtering, brand directory & instant search |
| **Member 3 — Product Detail, Swatches & Cart** | `product.html`, `css/components.css`, `css/pages/product.css`, `js/components/product-card.js`, `js/components/cart.js`, `js/pages/product.js` | Interactive product gallery, real-time card & PDP colorways, EU/INT/US sizing + Size Guide modal & persistent cart drawer |
| **Member 4 — Account Dashboard & Checkout** | `login.html`, `checkout.html`, `css/pages/login.css`, `css/pages/checkout.css`, `js/pages/login.js`, `js/pages/checkout.js` | Sign In / Create Account validation, editable member profile, Checkout flow, live shipping totals & Order History receipts |

---

## 4. How to Run & GitHub Pages

- **Local Preview (No Build Step):** Open `index.html` directly in a browser, use **VS Code Live Server**, or run a quick static server from the project root:
  ```bash
  python -m http.server 5500
  ```
  Then open `http://localhost:5500`.
- **GitHub Pages Deployment:** Push this repository to GitHub and enable **Settings → Pages → Deploy from a branch (`main` / `/ (root)`)**. Every HTML, CSS, JS, and WebP path is relative, so sub-path hosting (`https://<username>.github.io/<repo-name>/`) works with zero configuration.

---

## 5. Demo Credentials & `localStorage` Keys

- **Pre-Seeded Demo Account (`login.html`):**
  - **Email:** `demo@vernon.com`
  - **Password:** `123456`
  - *(You can also register any new account via the **Create Account** tab.)*
- **Client-Side Persistence Keys:** `vernon-theme` (Light/Dark mode), `store-cart` (shopping bag), `store-wishlist` (saved items), `store-recent-searches` (search history), `vernon_accounts` (registered demo users), `vernon_user` (active member session), and `vernon_orders` (completed checkout orders shown in Account Order History).
