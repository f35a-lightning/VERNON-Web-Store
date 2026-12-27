/* ==========================================================================
   VERNON — Checkout Page Controller
   File: js/pages/checkout.js
   Loads on: checkout.html only
   Reads:    localStorage 'store-cart' (via cart.js) & 'vernon_user' (from login.js)
   Writes:   localStorage 'vernon_orders' (completed order & transaction history)
   Provides: Live order summary, delivery cost updates, validation & confirmation
   ========================================================================== */
(function () {
  'use strict';

  const money = window.Store.money;
  const esc = window.Store.esc;
  const CART_KEY = window.Store.CART_KEY || 'store-cart';
  const USER_KEY = 'vernon_user';
  const ORDERS_KEY = 'vernon_orders';
  const EXPRESS_FEE = 3.00;

  const checkoutContent = document.getElementById('checkout-content');
  const confirmBox = document.getElementById('order-confirm');
  const formEl = document.getElementById('checkout-form');

  const summaryItemsEl = document.getElementById('summary-items');
  const summaryEmptyEl = document.getElementById('summary-empty');
  const summaryCountEl = document.getElementById('summary-item-count');
  const summarySubtotalEl = document.getElementById('summary-subtotal');
  const summaryShippingEl = document.getElementById('summary-shipping');
  const summaryTotalEl = document.getElementById('summary-total');
  const emptyCartAlert = document.getElementById('empty-cart-alert');

  /* --- 1. Read Cart & User Helpers --- */

  function readCartItems() {
    if (window.Store && window.Store.getCart) {
      return window.Store.getCart();
    }
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch (e) {
      return [];
    }
  }

  function getSignedInUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveOrderToHistory(orderRecord) {
    let orders = [];
    try {
      const saved = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
      if (Array.isArray(saved)) {
        orders = saved;
      }
    } catch (e) {
      orders = [];
    }

    // Place newest order at the front of the array
    orders.unshift(orderRecord);

    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function formatOrderDate(dateObj) {
    return dateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /* --- 2. Calculate Live Totals & Render Order Summary --- */

  function getSelectedDelivery() {
    const selected = document.querySelector('input[name="delivery"]:checked');
    return selected ? selected.value : 'standard';
  }

  function getSelectedPayment() {
    const selected = document.querySelector('input[name="payment"]:checked');
    return selected ? selected.value : 'Cash on Delivery';
  }

  function getShippingCost(itemCount) {
    if (itemCount === 0) return 0;
    return getSelectedDelivery() === 'express' ? EXPRESS_FEE : 0;
  }

  function renderOrderSummary() {
    const items = readCartItems();
    let totalQty = 0;
    let subtotal = 0;

    items.forEach(function (item) {
      totalQty += Number(item.qty) || 1;
      subtotal += (Number(item.qty) || 1) * Number(item.price);
    });

    const shipping = getShippingCost(items.length);
    const grandTotal = subtotal + shipping;

    summaryCountEl.textContent = totalQty + (totalQty === 1 ? ' item' : ' items');
    summarySubtotalEl.textContent = money(subtotal);
    summaryShippingEl.textContent = shipping > 0 ? money(shipping) : 'Free';
    summaryTotalEl.textContent = money(grandTotal);

    if (items.length === 0) {
      summaryEmptyEl.hidden = false;
      summaryItemsEl.innerHTML = '';
      return;
    }

    summaryEmptyEl.hidden = true;
    emptyCartAlert.hidden = true;

    summaryItemsEl.innerHTML = items.map(function (item) {
      const qty = Number(item.qty) || 1;
      const lineTotal = qty * Number(item.price);
      const details = [];
      if (item.color) details.push(item.color);
      if (item.size) details.push(item.size);
      details.push('Qty: ' + qty);

      return (
        '<li class="summary-item">' +
        '<div class="summary-item__img">' +
        '<img src="' + esc(item.src) + '" alt="' + esc(item.name) + '">' +
        '</div>' +
        '<div>' +
        '<p class="summary-item__name">' + esc(item.name) + '</p>' +
        '<p class="summary-item__meta">' + esc(details.join(' · ')) + '</p>' +
        '</div>' +
        '<span class="summary-item__price">' + money(lineTotal) + '</span>' +
        '</li>'
      );
    }).join('');
  }

  /* --- 3. Auto-Fill Saved Profile Details from Signed-In Account --- */

  function prefillSignedInUser() {
    const user = getSignedInUser();
    if (!user) return;

    const nameInput = document.getElementById('checkout-name');
    const emailInput = document.getElementById('checkout-email');
    const phoneInput = document.getElementById('checkout-phone');
    const addressInput = document.getElementById('checkout-address');
    const noteEl = document.getElementById('autofill-note');
    let filledAny = false;

    if (user.name && nameInput && !nameInput.value) {
      nameInput.value = user.name;
      filledAny = true;
    }
    if (user.email && emailInput && !emailInput.value) {
      emailInput.value = user.email;
      filledAny = true;
    }
    if (user.phone && phoneInput && !phoneInput.value) {
      phoneInput.value = user.phone;
      filledAny = true;
    }
    if (user.address && addressInput && !addressInput.value) {
      addressInput.value = user.address;
      filledAny = true;
    }
    if (filledAny && noteEl) {
      noteEl.hidden = false;
    }
  }

  /* --- 4. Step-by-Step Validation Helpers --- */

  function isValidEmail(email) {
    const atIndex = email.indexOf('@');
    const dotIndex = email.lastIndexOf('.');
    return atIndex > 0 && dotIndex > atIndex + 1 && dotIndex < email.length - 1;
  }

  function countDigits(phoneText) {
    let digitCount = 0;
    for (let i = 0; i < phoneText.length; i++) {
      const ch = phoneText.charAt(i);
      if (ch >= '0' && ch <= '9') {
        digitCount += 1;
      }
    }
    return digitCount;
  }

  function showFieldError(inputId, errorId, message) {
    const inputEl = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (inputEl) inputEl.classList.add('is-invalid');
    if (errorEl) errorEl.textContent = message;
  }

  function clearFieldError(inputId, errorId) {
    const inputEl = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (inputEl) inputEl.classList.remove('is-invalid');
    if (errorEl) errorEl.textContent = '';
  }

  function bindAutoClearError(inputId, errorId) {
    const inputEl = document.getElementById(inputId);
    if (!inputEl) return;
    inputEl.addEventListener('input', function () {
      clearFieldError(inputId, errorId);
    });
  }

  function generateOrderNumber() {
    const randomCode = Math.floor(1000 + Math.random() * 9000);
    return 'VRN-2026-' + randomCode;
  }

  /* --- 5. Delivery Radio Listeners & Cart Sync --- */

  const deliveryRadios = document.querySelectorAll('input[name="delivery"]');
  deliveryRadios.forEach(function (radio) {
    radio.addEventListener('change', renderOrderSummary);
  });

  window.addEventListener('vernon:cartchange', renderOrderSummary);

  /* --- 6. Form Submission, Order Persistence & Confirmation --- */

  formEl.addEventListener('submit', function (event) {
    event.preventDefault();

    const items = readCartItems();
    if (items.length === 0) {
      emptyCartAlert.hidden = false;
      emptyCartAlert.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const fullName = document.getElementById('checkout-name').value.trim();
    const email = document.getElementById('checkout-email').value.trim();
    const phone = document.getElementById('checkout-phone').value.trim();
    const address = document.getElementById('checkout-address').value.trim();
    const city = document.getElementById('checkout-city').value.trim();
    let isValid = true;

    clearFieldError('checkout-name', 'checkout-name-error');
    clearFieldError('checkout-email', 'checkout-email-error');
    clearFieldError('checkout-phone', 'checkout-phone-error');
    clearFieldError('checkout-address', 'checkout-address-error');
    clearFieldError('checkout-city', 'checkout-city-error');

    if (fullName === '') {
      showFieldError('checkout-name', 'checkout-name-error', 'Please enter your full name.');
      isValid = false;
    }

    if (email === '') {
      showFieldError('checkout-email', 'checkout-email-error', 'Please enter your email address.');
      isValid = false;
    } else if (!isValidEmail(email)) {
      showFieldError('checkout-email', 'checkout-email-error', 'Please enter a valid email address.');
      isValid = false;
    }

    if (phone === '') {
      showFieldError('checkout-phone', 'checkout-phone-error', 'Please enter your phone number.');
      isValid = false;
    } else if (countDigits(phone) < 8) {
      showFieldError('checkout-phone', 'checkout-phone-error', 'Phone number must contain at least 8 digits.');
      isValid = false;
    }

    if (address === '') {
      showFieldError('checkout-address', 'checkout-address-error', 'Please enter your street address.');
      isValid = false;
    }

    if (city === '') {
      showFieldError('checkout-city', 'checkout-city-error', 'Please enter your city or province.');
      isValid = false;
    }

    if (!isValid) return;

    // Calculate final order totals before saving and clearing the cart
    let subtotal = 0;
    items.forEach(function (item) {
      subtotal += (Number(item.qty) || 1) * Number(item.price);
    });

    const isExpress = getSelectedDelivery() === 'express';
    const shipping = getShippingCost(items.length);
    const grandTotal = subtotal + shipping;
    const deliveryName = isExpress ? 'Express Delivery' : 'Standard Delivery';
    const deliveryLabel = isExpress ? 'Express Delivery ($3.00)' : 'Standard Delivery (Free)';
    const paymentLabel = getSelectedPayment();
    const orderNumber = generateOrderNumber();

    // Link order to signed-in user's email if logged in, otherwise checkout form email
    const signedInUser = getSignedInUser();
    const accountEmail = signedInUser && signedInUser.email
      ? signedInUser.email.toLowerCase()
      : email.toLowerCase();

    const purchasedItems = items.map(function (item) {
      return {
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.qty) || 1,
        color: item.color || '',
        size: item.size || '',
        image: item.src || '',
      };
    });

    saveOrderToHistory({
      orderId: orderNumber,
      userEmail: accountEmail,
      customerName: fullName,
      phone: phone,
      address: address + ', ' + city,
      date: formatOrderDate(new Date()),
      deliveryMethod: deliveryName,
      paymentMethod: paymentLabel,
      status: 'Confirmed',
      items: purchasedItems,
      subtotal: subtotal,
      shippingFee: shipping,
      total: grandTotal,
    });

    // Clear cart in localStorage and reset navbar badge to 0
    if (window.Store && window.Store.clearCart) {
      window.Store.clearCart();
    } else {
      localStorage.setItem(CART_KEY, '[]');
      const badgeEl = document.getElementById('cart-count');
      if (badgeEl) badgeEl.textContent = '0';
    }

    // Show clean Order Confirmation box
    document.getElementById('confirm-order-number').textContent = orderNumber;
    document.getElementById('confirm-summary-text').textContent =
      'Thank you, ' + fullName + '. A confirmation receipt has been saved to your account for ' +
      email + ' and your order will be shipped to ' + address + ', ' + city + '.';
    document.getElementById('confirm-delivery').textContent = deliveryLabel;
    document.getElementById('confirm-payment').textContent = paymentLabel;
    document.getElementById('confirm-total').textContent = money(grandTotal);

    checkoutContent.hidden = true;
    confirmBox.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  bindAutoClearError('checkout-name', 'checkout-name-error');
  bindAutoClearError('checkout-email', 'checkout-email-error');
  bindAutoClearError('checkout-phone', 'checkout-phone-error');
  bindAutoClearError('checkout-address', 'checkout-address-error');
  bindAutoClearError('checkout-city', 'checkout-city-error');

  prefillSignedInUser();
  renderOrderSummary();
})();
