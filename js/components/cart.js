/* ==========================================================================
   VERNON — Slide-Out Cart Drawer & Wishlist Store
   File: js/components/cart.js
   Loads on: all 6 pages (index, catalog, brands, product, login, checkout)
   Reads:    window.Store (money, esc)
   Provides: window.Store.addItemToCart, getCart, clearCart, openCart, closeCart
   ========================================================================== */
(function () {
  'use strict';

  const money = window.Store.money;
  const esc = window.Store.esc;
  const CART_KEY = 'store-cart';
  const WISH_KEY = 'store-wishlist';

  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('overlay');
  const listEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const countEl = document.getElementById('cart-count');

  /* --- 1. Persistent Cart State (localStorage) --- */
  // Each item uses a composite key "id|color|size" so different variants stay separate.

  function loadCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.map(function (item) {
        return {
          key: item.key || [item.id, item.color || '', item.size || ''].join('|'),
          id: item.id,
          name: item.name,
          price: Number(item.price),
          color: item.color || '',
          size: item.size || '',
          src: item.src || '',
          qty: Number(item.qty) || 1,
        };
      });
    } catch (e) {
      return [];
    }
  }

  let cart = loadCart();

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function getCart() {
    cart = loadCart();
    return cart.slice();
  }

  function clearCart() {
    cart = [];
    saveCart();
    renderCart(false);
    window.dispatchEvent(new CustomEvent('vernon:cartchange'));
  }

  /* --- 2. Drawer Open / Close Transitions --- */

  function openCart() {
    if (!drawer || !overlay) return;
    overlay.hidden = false;
    requestAnimationFrame(function () {
      overlay.classList.add('is-open');
      drawer.classList.add('is-open');
    });
  }

  function closeCart() {
    if (!drawer || !overlay) return;
    overlay.classList.remove('is-open');
    drawer.classList.remove('is-open');
    setTimeout(function () {
      overlay.hidden = true;
    }, 300);
  }

  /* --- 3. Render Cart Lines, Subtotal & Badge --- */

  function renderCart(animateBadge) {
    if (!listEl || !countEl || !totalEl) return;

    let totalItems = 0;
    let subtotal = 0;
    cart.forEach(function (item) {
      totalItems += item.qty;
      subtotal += item.qty * item.price;
    });

    countEl.textContent = totalItems;
    totalEl.textContent = money(subtotal);

    if (animateBadge) {
      countEl.classList.add('bump');
      setTimeout(function () {
        countEl.classList.remove('bump');
      }, 300);
    }

    if (cart.length === 0) {
      listEl.innerHTML = '<li class="drawer__empty">Your bag is empty.</li>';
      return;
    }

    listEl.innerHTML = cart.map(function (item) {
      const metaParts = [];
      if (item.color) metaParts.push(item.color);
      if (item.size) metaParts.push(item.size);
      const variantMeta = metaParts.join(' · ');

      const colorQuery = item.color ? '&color=' + encodeURIComponent(item.color) : '';
      const href = 'product.html?id=' + encodeURIComponent(item.id) + colorQuery;

      return (
        '<li class="cart-line" data-key="' + esc(item.key) + '">' +
        '<a href="' + href + '"><img src="' + esc(item.src) + '" alt="' + esc(item.name) + '"></a>' +
        '<div>' +
        '<h3><a href="' + href + '">' + esc(item.name) + '</a></h3>' +
        (variantMeta ? '<p class="cart-line__meta">' + esc(variantMeta) + '</p>' : '') +
        '<p>' + money(item.price) + '</p>' +
        '<div class="qty">' +
        '<button type="button" data-act="dec" aria-label="Decrease quantity">−</button>' +
        '<span>' + item.qty + '</span>' +
        '<button type="button" data-act="inc" aria-label="Increase quantity">+</button>' +
        '</div>' +
        '</div>' +
        '<button type="button" class="cart-line__remove" data-act="remove">Remove</button>' +
        '</li>'
      );
    }).join('');
  }

  function addItemToCart(itemData) {
    const color = itemData.color || '';
    const size = itemData.size || '';
    const key = [itemData.id, color, size].join('|');

    const existing = cart.find(function (item) {
      return item.key === key;
    });

    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        key: key,
        id: itemData.id,
        name: itemData.name,
        price: Number(itemData.price),
        color: color,
        size: size,
        src: itemData.src || '',
        qty: 1,
      });
    }

    saveCart();
    renderCart(true);
    window.dispatchEvent(new CustomEvent('vernon:cartchange'));
    openCart();
  }

  /* --- 4. Event Listeners (Quick Add, Quantity Controls, Escape) --- */

  document.addEventListener('click', function (event) {
    const addBtn = event.target.closest('.add-to-cart');
    if (!addBtn) return;

    const card = addBtn.closest('[data-id]');
    if (!card) return;

    const imgEl = card.querySelector('img');
    addItemToCart({
      id: card.dataset.id,
      name: card.dataset.name,
      price: card.dataset.price,
      color: card.dataset.color || '',
      size: card.dataset.size || '',
      src: card.dataset.src || (imgEl ? imgEl.src : ''),
    });
  });

  if (listEl) {
    listEl.addEventListener('click', function (event) {
      const action = event.target.dataset.act;
      if (!action) return;

      const line = event.target.closest('.cart-line');
      if (!line) return;

      const index = cart.findIndex(function (item) {
        return item.key === line.dataset.key;
      });
      if (index === -1) return;

      if (action === 'inc') cart[index].qty += 1;
      if (action === 'dec') cart[index].qty -= 1;
      if (action === 'remove' || cart[index].qty < 1) {
        cart.splice(index, 1);
      }

      saveCart();
      renderCart(true);
      window.dispatchEvent(new CustomEvent('vernon:cartchange'));
    });
  }

  const openBtn = document.getElementById('cart-open');
  const closeBtn = document.getElementById('cart-close');
  if (openBtn) openBtn.addEventListener('click', openCart);
  if (closeBtn) closeBtn.addEventListener('click', closeCart);
  if (overlay) overlay.addEventListener('click', closeCart);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeCart();
  });

  /* --- 5. Wishlist Store (localStorage, used on product.html) --- */

  const wishlist = {
    all: function () {
      try {
        return JSON.parse(localStorage.getItem(WISH_KEY) || '[]');
      } catch (e) {
        return [];
      }
    },
    has: function (id) {
      return wishlist.all().includes(id);
    },
    toggle: function (id) {
      const items = wishlist.all();
      const idx = items.indexOf(id);
      if (idx >= 0) {
        items.splice(idx, 1);
      } else {
        items.push(id);
      }
      try {
        localStorage.setItem(WISH_KEY, JSON.stringify(items));
      } catch (e) {
        // Ignore storage errors
      }
      return idx < 0;
    },
  };

  renderCart(false);

  Object.assign(window.Store, {
    CART_KEY: CART_KEY,
    getCart: getCart,
    clearCart: clearCart,
    renderCart: renderCart,
    addItemToCart: addItemToCart,
    openCart: openCart,
    closeCart: closeCart,
    wishlist: wishlist,
  });
})();
