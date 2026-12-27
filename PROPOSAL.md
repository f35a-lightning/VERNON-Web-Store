# VERNON — Men's Editorial E-Commerce Storefront
**Course:** Year 2 Front-End Fundamentals (CADT)  
**Team Size:** 4 Members  
**Tech Stack:** Semantic HTML5, Standard CSS3 (Flexbox, Grid, Custom Properties, Media Queries), Vanilla JavaScript (`localStorage`, DOM Events, URL Parameters)

---

## 1. Project Proposal Brief

### 1. One-Sentence Problem
Young men in Cambodia struggle to discover, compare, and purchase coordinated menswear, footwear, bags, and everyday accessories online without jumping across messy social media pages that lack structured sizing, filtering, and transparent pricing.

### 2. Target Users
- **University students & young professionals (ages 18–32)** looking for dependable everyday clothing, office wear, commuter bags, and accessories.
- **Mobile-first shoppers** who want fast browsing, clear color/size previews, and simple checkout options (Cash on Delivery, ABA KHQR, or Card) without needing to message a seller manually.

### 3. Current Workaround & Why It Isn't Good Enough
Currently, most shoppers rely on **Facebook Pages, Instagram posts, and Telegram channels** to browse men's fashion and carry gear:
- Prices and available sizes are often hidden behind "DM for price" or buried in old photo albums.
- There is no way to filter by budget, color, occasion (e.g., Work & Office vs. Campus), or brand.
- Customers must manually type product screenshots and delivery details into chat, causing slow responses and order mistakes.

### 4. Top 3 Website Features Solving It
1. **Faceted Catalog, Brand Directory & Instant Search (`catalog.html`, `brands.html`)** — Shoppers can filter products in real time by department, brand, price bracket, color, occasion, and garment attributes, or search instantly across the entire catalog with live preview cards.
2. **Interactive Product Visualization & Adaptive Sizing (`product.html`, `index.html`)** — Shoppers preview colorways in real time via interactive swatches on product cards and the Product Detail Page, switch size units (EU / INT / US), and open a clear Size Guide modal before adding to their bag.
3. **Persistent Bag, Member Login & Structured Checkout (`login.html`, `checkout.html`)** — Cart items and signed-in member details persist via `localStorage`, auto-filling checkout details, updating shipping totals live (Standard Free vs. Express \$3.00), and generating an instant order confirmation receipt.

---

## 2. Six-Page Site Map

| Page | File | Purpose |
| :--- | :--- | :--- |
| **1. Flagship Home** | `index.html` | Interactive 90-frame scroll-scrubbed storefront hero (Light & Dark mode), 4 Department cards, Shop by Occasion grid, Trending Now products, and Trust promises. |
| **2. Dynamic Catalog** | `catalog.html` | Filterable product catalog with sidebar checkboxes, live item counts, removable filter chips, price sorting, and "Load More" pagination. |
| **3. Brand Directory** | `brands.html` | 10 Core Anchor brand showcase cards plus a filterable A–Z brand index linked directly to filtered catalog views. |
| **4. Product Detail Page** | `product.html` | Multi-angle image gallery, colorway thumbnail selector, EU/INT/US size switcher, Size Guide modal, wishlist toggle, and related products. |
| **5. Account / Login** | `login.html` | Tabbed Sign In and Create Account forms with inline validation, `localStorage` session persistence, and active member dashboard. |
| **6. Checkout** | `checkout.html` | Two-column responsive checkout form with live cart summary, delivery fee calculation, validation, and Order Confirmation box. |

---

## 3. Interactive JavaScript Features

- **Unified Header, Mobile Menu & Theme Switcher (`js/components/header.js`)**: Populates desktop mega-menus, toggles the mobile accordion drawer, highlights active pages, persists Light/Dark mode (`vernon-theme`), displays the signed-in user's name (`vernon_user`), and validates the footer newsletter form.
- **Persistent Slide-Out Shopping Bag (`js/components/cart.js`)**: Stores cart items in `localStorage` (`store-cart`) by variant (`id|color|size`), updates the live navbar badge, lets users adjust quantities or remove items, and links directly to `checkout.html`.
- **Real-Time Color Swatch Swapping (`js/components/product-card.js`)**: Hovering or clicking any swatch dot swaps the card photo, updates the link to the chosen color, and passes the selected color into Quick Add.
- **Debounced Instant Search Overlay (`js/components/search.js`)**: Searches across all products as you type, saves recent searches in `localStorage`, and animates an inline SVG character based on search state.
- **Faceted Filtering & URL Sync (`js/pages/catalog.js`)**: Reads/writes query parameters (`?category=`, `?brand=`, `?q=`), calculates live sidebar counts, and renders active filter chips.
- **Account Authentication & Checkout Validation (`js/pages/login.js`, `js/pages/checkout.js`)**: Step-by-step client-side form validation with inline error messages, auto-clearing on input, user auto-fill at checkout, live shipping total updates, and order number generation (`VRN-2026-XXXX`).
