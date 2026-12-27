/* ==========================================================================
   VERNON — Header, Mega-Menu, Mobile Nav, User Account & Theme Switcher
   File: js/components/header.js
   Loads on: all 6 pages (index, catalog, brands, product, login, checkout)
   Reads:    window.Store (MENU, DEPARTMENTS, img, slug, esc)
   Provides: Theme toggle, signed-in dot badge, mobile nav & footer form
   ========================================================================== */
(function () {
  'use strict';

  const MENU = window.Store.MENU;
  const DEPARTMENTS = window.Store.DEPARTMENTS;
  const img = window.Store.img;
  const slug = window.Store.slug;
  const esc = window.Store.esc;

  const THEME_KEY = 'vernon-theme';
  const USER_KEY = 'vernon_user';

  /* --- 1. Theme Engine (Light / Dark Mode) --- */

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {
      // Ignore storage errors in private browsing
    }
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(nextTheme, persist) {
    const theme = nextTheme === 'dark' ? 'dark' : 'light';
    const isDark = theme === 'dark';
    document.documentElement.dataset.theme = theme;

    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (e) {
        // Ignore storage errors
      }
    }

    const themeButtons = document.querySelectorAll('[data-theme-toggle]');
    themeButtons.forEach(function (btn) {
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      const labelEl = btn.querySelector('[data-theme-label]');
      if (labelEl) {
        labelEl.textContent = isDark ? 'Light' : 'Dark';
      }
    });

    window.dispatchEvent(new CustomEvent('vernon:themechange', { detail: { theme: theme } }));
  }

  document.addEventListener('click', function (event) {
    if (!event.target.closest('[data-theme-toggle]')) return;
    const nextTheme = getSavedTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme, true);
  });

  applyTheme(getSavedTheme(), false);

  /* --- 2. Signed-In Account Dot Badge & Tooltip --- */

  function getSignedInUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (!raw) return null;
      const user = JSON.parse(raw);
      if (user && user.name) return user;
    } catch (e) {
      // Ignore malformed data
    }
    return null;
  }

  function updateAccountNav() {
    const user = getSignedInUser();
    const accountLink = document.getElementById('nav-account-link');
    const accountDot = document.getElementById('account-dot');
    const mobileAccountLink = document.getElementById('mobile-account-link');

    if (user) {
      const label = 'Account (' + user.name + ')';
      if (accountDot) accountDot.hidden = false;
      if (accountLink) {
        accountLink.setAttribute('title', label);
        accountLink.setAttribute('aria-label', label);
      }
      if (mobileAccountLink) {
        const firstName = user.name.trim().split(' ')[0];
        mobileAccountLink.textContent = 'Account (' + firstName + ')';
      }
    } else {
      if (accountDot) accountDot.hidden = true;
      if (accountLink) {
        accountLink.setAttribute('title', 'Account');
        accountLink.setAttribute('aria-label', 'Account');
      }
      if (mobileAccountLink) {
        mobileAccountLink.textContent = 'Account / Login';
      }
    }
  }

  /* --- 3. Desktop Mega-Menu & Mobile Accordion Builders --- */

  function resolveSubItem(catKey, entry) {
    if (typeof entry === 'string') {
      return {
        name: entry,
        href: 'catalog.html?category=' + catKey + '&subcategory=' + slug(entry),
      };
    }
    return entry;
  }

  function buildBrandHref(catKey, brandName) {
    const encoded = encodeURIComponent(brandName);
    if (DEPARTMENTS.includes(catKey)) {
      return 'catalog.html?category=' + catKey + '&brand=' + encoded;
    }
    return 'catalog.html?brand=' + encoded;
  }

  function renderSubcategoryList(catKey, config) {
    const items = config.sub.map(function (entry) {
      return resolveSubItem(catKey, entry);
    });
    const toLi = function (item) {
      return '<li><a href="' + item.href + '">' + esc(item.name) + '</a></li>';
    };

    if (config.cols === 2) {
      const midpoint = Math.ceil(items.length / 2);
      return (
        '<div class="mega__subgrid">' +
        '<ul>' + items.slice(0, midpoint).map(toLi).join('') + '</ul>' +
        '<ul>' + items.slice(midpoint).map(toLi).join('') + '</ul>' +
        '</div>'
      );
    }
    return '<ul>' + items.map(toLi).join('') + '</ul>';
  }

  function buildMegaPanel(catKey) {
    const config = MENU[catKey];
    if (!config) return '';

    let featureHref = 'catalog.html';
    if (catKey === 'brand') {
      featureHref = 'brands.html';
    } else if (DEPARTMENTS.includes(catKey)) {
      featureHref = 'catalog.html?category=' + catKey;
    }

    const brandItems = config.brands.map(function (brand) {
      return '<li><a href="' + buildBrandHref(catKey, brand) + '">' + esc(brand) + '</a></li>';
    }).join('');

    const featureCards = config.feature.map(function (pair) {
      const photoId = pair[0];
      const caption = pair[1];
      return (
        '<a class="mega__card" href="' + featureHref + '">' +
        '<img src="' + img(photoId, 500) + '" alt="' + esc(caption) + '" loading="lazy">' +
        '<span>' + esc(caption) + '</span>' +
        '</a>'
      );
    }).join('');

    const ctaHtml = config.cta
      ? '<a class="mega__cta" href="' + config.cta.href + '">' + esc(config.cta.label) + '</a>'
      : '';

    return (
      '<div class="mega__inner' + (config.cols === 2 ? ' mega__inner--split' : '') + '">' +
      '<div class="mega__col">' +
      '<h3 class="mega__title">' + esc(config.subTitle) + '</h3>' +
      renderSubcategoryList(catKey, config) +
      '</div>' +
      '<div class="mega__col">' +
      '<h3 class="mega__title">' + esc(config.brandTitle || 'Featured Brands') + '</h3>' +
      '<ul>' + brandItems + '</ul>' +
      ctaHtml +
      '</div>' +
      '<div class="mega__features">' + featureCards + '</div>' +
      '</div>'
    );
  }

  function renderNavigationMenus() {
    const megaPanels = document.querySelectorAll('[data-mega]');
    megaPanels.forEach(function (panel) {
      panel.innerHTML = buildMegaPanel(panel.dataset.mega);
    });

    const mobileList = document.getElementById('mobile-menu-list');
    if (!mobileList) return;

    // 6 main categories in accordion list
    const accordionsHtml = Object.keys(MENU).map(function (catKey) {
      const config = MENU[catKey];
      const items = config.sub.map(function (entry) {
        return resolveSubItem(catKey, entry);
      });
      const listHtml = items.map(function (item) {
        return '<li><a href="' + item.href + '">' + esc(item.name) + '</a></li>';
      }).join('');
      const ctaRow = config.cta
        ? '<li><a href="' + config.cta.href + '"><strong>' + esc(config.cta.label) + '</strong></a></li>'
        : '';

      return (
        '<details>' +
        '<summary>' + esc(config.label) + '</summary>' +
        '<ul>' + listHtml + ctaRow + '</ul>' +
        '</details>'
      );
    }).join('');

    // Secondary mobile quick links for Account and Checkout
    const secondaryLinksHtml =
      '<div class="mobile-menu__secondary">' +
      '<a href="login.html" id="mobile-account-link">Account / Login</a>' +
      '<a href="checkout.html">Checkout</a>' +
      '</div>';

    mobileList.innerHTML = accordionsHtml + secondaryLinksHtml;
  }

  /* --- 4. Active Link Highlighting & Mobile Drawer Toggle --- */

  function highlightActiveNavLink() {
    const page = window.location.pathname.split('/').pop() || 'index.html';
    const category = new URLSearchParams(window.location.search).get('category') || '';

    const navLinks = document.querySelectorAll('.nav__item > a');
    navLinks.forEach(function (link) {
      const href = link.getAttribute('href') || '';
      const isActive =
        (page === 'brands.html' && href === 'brands.html') ||
        (page === 'catalog.html' && !category && href === 'catalog.html') ||
        (page === 'catalog.html' && category && href === 'catalog.html?category=' + category);

      link.classList.toggle('is-active', Boolean(isActive));
    });

    const accountLink = document.getElementById('nav-account-link');
    if (accountLink) {
      accountLink.classList.toggle('is-active', page === 'login.html');
    }

    const mobileSecondaryLinks = document.querySelectorAll('.mobile-menu__secondary a');
    mobileSecondaryLinks.forEach(function (link) {
      const href = link.getAttribute('href') || '';
      link.classList.toggle('is-active', href === page);
    });
  }

  function initMobileMenuToggle() {
    const menuBtn = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    if (!menuBtn || !mobileMenu) return;

    menuBtn.addEventListener('click', function () {
      const willOpen = mobileMenu.hidden;
      mobileMenu.hidden = !willOpen;
      menuBtn.setAttribute('aria-label', willOpen ? 'Close menu' : 'Open menu');
      document.body.classList.toggle('menu-open', willOpen);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1024 && !mobileMenu.hidden) {
        mobileMenu.hidden = true;
        menuBtn.setAttribute('aria-label', 'Open menu');
        document.body.classList.remove('menu-open');
      }
    });
  }

  /* --- 5. Shared Footer Newsletter Form --- */

  function initFooterNewsletter() {
    const formEl = document.getElementById('dispatch-form');
    const inputEl = document.getElementById('dispatch-email');
    const statusEl = document.getElementById('dispatch-status');
    if (!formEl || !inputEl || !statusEl) return;

    formEl.addEventListener('submit', function (event) {
      event.preventDefault();
      const email = inputEl.value.trim();

      if (!email || !email.includes('@') || !email.includes('.')) {
        statusEl.textContent = 'Please enter a valid email address.';
        inputEl.focus();
        return;
      }

      statusEl.textContent = 'Subscribed to the VERNON Editorial Dispatch.';
      inputEl.value = '';
    });
  }

  renderNavigationMenus();
  updateAccountNav();
  highlightActiveNavLink();
  initMobileMenuToggle();
  initFooterNewsletter();

  // Export helper so login.js can refresh the account dot & tooltip immediately
  window.Store.updateAccountNav = updateAccountNav;
})();
