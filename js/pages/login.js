/* ==========================================================================
   VERNON — Login, Registration & Client Account Dashboard Controller
   File: js/pages/login.js
   Loads on: login.html only
   Uses:     localStorage keys 'vernon_accounts', 'vernon_user', 'vernon_orders'
   ========================================================================== */
(function () {
  'use strict';

  const money = window.Store.money;
  const esc = window.Store.esc;

  const USER_KEY = 'vernon_user';
  const ACCOUNTS_KEY = 'vernon_accounts';
  const ORDERS_KEY = 'vernon_orders';

  // Page header and view containers
  const pageTitleEl = document.getElementById('auth-page-title');
  const pageSubEl = document.getElementById('auth-page-sub');
  const formsCard = document.getElementById('auth-forms-card');
  const sessionCard = document.getElementById('auth-session');

  // Auth tabs and forms
  const tabSignIn = document.getElementById('tab-signin');
  const tabRegister = document.getElementById('tab-register');
  const panelSignIn = document.getElementById('panel-signin');
  const panelRegister = document.getElementById('panel-register');
  const signInForm = document.getElementById('signin-form');
  const registerForm = document.getElementById('register-form');

  // Dashboard header, stats and profile form
  const profileAvatarEl = document.getElementById('profile-avatar');
  const sessionHeading = document.getElementById('session-heading');
  const sessionEmail = document.getElementById('session-email');
  const logoutBtn = document.getElementById('logout-btn');
  const statOrdersEl = document.getElementById('stat-total-orders');
  const statSpentEl = document.getElementById('stat-total-spent');

  const profileForm = document.getElementById('profile-form');
  const profileNameInput = document.getElementById('profile-name');
  const profileEmailInput = document.getElementById('profile-email');
  const profilePhoneInput = document.getElementById('profile-phone');
  const profileAddressInput = document.getElementById('profile-address');
  const profileSuccessEl = document.getElementById('profile-success');

  // Order history elements
  const ordersCountLabel = document.getElementById('orders-count-label');
  const ordersFilterGroup = document.getElementById('orders-filter-group');
  const orderSearchInput = document.getElementById('order-search');
  const ordersEmptyEl = document.getElementById('orders-empty');
  const ordersEmptyTitle = document.getElementById('orders-empty-title');
  const ordersEmptySub = document.getElementById('orders-empty-sub');
  const ordersEmptyCta = document.getElementById('orders-empty-cta');
  const ordersListEl = document.getElementById('orders-list');

  // Active filter state for Order & Transaction History
  let activePaymentFilter = 'all';
  let activeSearchQuery = '';
  let successTimer = null;

  /* --- 1. localStorage Helpers (Accounts, Active User & Orders) --- */

  function getStoredAccounts() {
    let accounts = [];
    try {
      const saved = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
      if (Array.isArray(saved)) {
        accounts = saved;
      }
    } catch (e) {
      accounts = [];
    }

    // Seed one default demo account so live presentations work immediately
    const hasDemo = accounts.some(function (acc) {
      return acc.email === 'demo@vernon.com';
    });
    if (!hasDemo) {
      accounts.push({
        name: 'Alex Vernon',
        email: 'demo@vernon.com',
        password: '123456',
        phone: '',
        address: '',
      });
      saveStoredAccounts(accounts);
    }

    return accounts;
  }

  function saveStoredAccounts(accounts) {
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch (e) {
      // Ignore storage errors
    }
  }

  function getActiveUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setActiveUser(user) {
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) {
      // Ignore storage errors
    }
    if (window.Store && window.Store.updateAccountNav) {
      window.Store.updateAccountNav();
    }
  }

  function clearActiveUser() {
    try {
      localStorage.removeItem(USER_KEY);
    } catch (e) {
      // Ignore storage errors
    }
    if (window.Store && window.Store.updateAccountNav) {
      window.Store.updateAccountNav();
    }
  }

  function getStoredOrders() {
    try {
      const saved = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch (e) {
      return [];
    }
  }

  function getOrdersForUser(email) {
    if (!email) return [];
    const targetEmail = email.toLowerCase();
    return getStoredOrders().filter(function (order) {
      return order && order.userEmail && order.userEmail.toLowerCase() === targetEmail;
    });
  }

  /* --- 2. Simple Validation & Inline Error Helpers --- */

  function getInitials(fullName) {
    const trimmed = String(fullName || '').trim();
    if (!trimmed) return 'VN';

    const parts = trimmed.split(' ').filter(function (word) {
      return word.length > 0;
    });

    if (parts.length >= 2) {
      const firstChar = parts[0].charAt(0);
      const lastChar = parts[parts.length - 1].charAt(0);
      return (firstChar + lastChar).toUpperCase();
    }

    return parts[0].slice(0, 2).toUpperCase();
  }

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

  function bindAutoClearError(inputId, errorId, generalErrorId) {
    const inputEl = document.getElementById(inputId);
    if (!inputEl) return;
    inputEl.addEventListener('input', function () {
      clearFieldError(inputId, errorId);
      if (generalErrorId) {
        const banner = document.getElementById(generalErrorId);
        if (banner) banner.textContent = '';
      }
    });
  }

  /* --- 3. Tab Switching (Sign In / Create Account) --- */

  function showTab(tabName) {
    const isSignIn = tabName === 'signin';
    tabSignIn.classList.toggle('is-active', isSignIn);
    tabRegister.classList.toggle('is-active', !isSignIn);
    panelSignIn.hidden = !isSignIn;
    panelRegister.hidden = isSignIn;
  }

  tabSignIn.addEventListener('click', function () {
    showTab('signin');
  });

  tabRegister.addEventListener('click', function () {
    showTab('register');
  });

  /* --- 4. Render Client Account Dashboard & Transaction History --- */

  function buildOrderCardHtml(order, index) {
    const items = Array.isArray(order.items) ? order.items : [];
    const detailsId = 'order-details-' + index;

    const itemsHtml = items.map(function (item) {
      const qty = Number(item.quantity) || 1;
      const unitPrice = Number(item.price) || 0;
      const lineTotal = qty * unitPrice;
      const metaParts = [];
      if (item.color) metaParts.push(item.color);
      if (item.size) metaParts.push(item.size);
      metaParts.push('Qty ' + qty + ' × ' + money(unitPrice));

      const thumbHtml = item.image
        ? '<div class="order-item__thumb"><img src="' + esc(item.image) + '" alt="' + esc(item.name) + '"></div>'
        : '<div class="order-item__thumb"></div>';

      return (
        '<li class="order-item">' +
        thumbHtml +
        '<div>' +
        '<p class="order-item__name">' + esc(item.name) + '</p>' +
        '<p class="order-item__sub">' + esc(metaParts.join(' · ')) + '</p>' +
        '</div>' +
        '<span class="order-item__price">' + money(lineTotal) + '</span>' +
        '</li>'
      );
    }).join('');

    const shippingText = Number(order.shippingFee) > 0 ? money(order.shippingFee) : 'Free';

    return (
      '<article class="order-card">' +
      '<div class="order-card__top">' +
      '<div>' +
      '<h3 class="order-card__id">' + esc(order.orderId) + '</h3>' +
      '<p class="order-card__date">' + esc(order.date || 'Recent Order') + '</p>' +
      '</div>' +
      '<span class="status-badge">' + esc(order.status || 'Confirmed') + '</span>' +
      '</div>' +
      '<div class="order-card__summary">' +
      '<div class="order-card__meta">' +
      '<span>Payment: <strong>' + esc(order.paymentMethod || 'Cash on Delivery') + '</strong></span>' +
      '<span>Delivery: <strong>' + esc(order.deliveryMethod || 'Standard Delivery') + '</strong></span>' +
      '</div>' +
      '<div class="order-card__right">' +
      '<span class="order-card__total">' + money(order.total || 0) + '</span>' +
      '<button type="button" class="order-toggle-btn" data-toggle-target="' + detailsId + '">View Details</button>' +
      '</div>' +
      '</div>' +
      '<div class="order-details" id="' + detailsId + '" hidden>' +
      '<ul class="order-items">' + itemsHtml + '</ul>' +
      '<div class="order-breakdown">' +
      '<div class="order-shipping-info">' +
      '<strong>Shipping Address</strong>' +
      '<p>' + esc(order.customerName || '') + '</p>' +
      '<p>' + esc(order.address || 'Not provided') + '</p>' +
      (order.phone ? '<p>Tel: ' + esc(order.phone) + '</p>' : '') +
      '</div>' +
      '<div class="order-totals">' +
      '<div class="order-totals__row"><span>Subtotal</span><span>' + money(order.subtotal || 0) + '</span></div>' +
      '<div class="order-totals__row"><span>Shipping</span><span>' + shippingText + '</span></div>' +
      '<div class="order-totals__row order-totals__row--grand"><span>Total</span><span>' + money(order.total || 0) + '</span></div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  function renderOrdersHistory(userOrders) {
    const query = activeSearchQuery.trim().toLowerCase();

    const filteredOrders = userOrders.filter(function (order) {
      const paymentMatches =
        activePaymentFilter === 'all' ||
        (order.paymentMethod || '').toLowerCase() === activePaymentFilter.toLowerCase();
      const searchMatches =
        query === '' ||
        (order.orderId || '').toLowerCase().includes(query);
      return paymentMatches && searchMatches;
    });

    const totalCount = userOrders.length;
    ordersCountLabel.textContent = totalCount + (totalCount === 1 ? ' order' : ' orders');

    if (totalCount === 0) {
      ordersEmptyEl.hidden = false;
      ordersEmptyTitle.textContent = "You haven't placed any orders yet.";
      ordersEmptySub.textContent = 'When you complete a checkout, your order receipt and item breakdown will appear here.';
      ordersEmptyCta.hidden = false;
      ordersListEl.innerHTML = '';
      return;
    }

    if (filteredOrders.length === 0) {
      ordersEmptyEl.hidden = false;
      ordersEmptyTitle.textContent = 'No orders match your filter.';
      ordersEmptySub.textContent = 'Try selecting "All" or clearing your Order ID search.';
      ordersEmptyCta.hidden = true;
      ordersListEl.innerHTML = '';
      return;
    }

    ordersEmptyEl.hidden = true;
    ordersListEl.innerHTML = filteredOrders.map(buildOrderCardHtml).join('');
  }

  function renderDashboard(activeUser) {
    pageTitleEl.textContent = 'Client Account';
    pageSubEl.textContent = 'Manage your saved delivery details and review your VERNON order history.';

    if (profileAvatarEl) {
      profileAvatarEl.textContent = getInitials(activeUser.name);
    }
    sessionHeading.textContent = activeUser.name;
    sessionEmail.textContent = activeUser.email + ' · VERNON Member';

    // Populate editable profile fields
    profileNameInput.value = activeUser.name || '';
    profileEmailInput.value = activeUser.email || '';
    profilePhoneInput.value = activeUser.phone || '';
    profileAddressInput.value = activeUser.address || '';

    // Calculate summary stats dynamically from this user's orders
    const userOrders = getOrdersForUser(activeUser.email);
    let totalSpent = 0;
    userOrders.forEach(function (order) {
      totalSpent += Number(order.total) || 0;
    });

    statOrdersEl.textContent = String(userOrders.length);
    statSpentEl.textContent = money(totalSpent);

    renderOrdersHistory(userOrders);
  }

  function renderAuthView() {
    const activeUser = getActiveUser();

    if (activeUser && activeUser.name) {
      formsCard.hidden = true;
      sessionCard.hidden = false;
      renderDashboard(activeUser);
    } else {
      pageTitleEl.textContent = 'Member Access';
      pageSubEl.textContent = 'Sign in to auto-fill your checkout details or create a new VERNON account in seconds.';
      formsCard.hidden = false;
      sessionCard.hidden = true;
    }
  }

  /* --- 5. Profile Edit Form Validation & Save --- */

  profileForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const activeUser = getActiveUser();
    if (!activeUser) return;

    const nextName = profileNameInput.value.trim();
    const nextPhone = profilePhoneInput.value.trim();
    const nextAddress = profileAddressInput.value.trim();
    let isValid = true;

    clearFieldError('profile-name', 'profile-name-error');
    clearFieldError('profile-phone', 'profile-phone-error');
    clearFieldError('profile-address', 'profile-address-error');
    profileSuccessEl.hidden = true;

    if (nextName === '') {
      showFieldError('profile-name', 'profile-name-error', 'Full name cannot be empty.');
      isValid = false;
    }

    if (nextPhone !== '' && countDigits(nextPhone) < 8) {
      showFieldError('profile-phone', 'profile-phone-error', 'Phone number must contain at least 8 digits.');
      isValid = false;
    }

    if (!isValid) return;

    // Save updated profile to active session ('vernon_user')
    const updatedUser = {
      name: nextName,
      email: activeUser.email,
      phone: nextPhone,
      address: nextAddress,
      remember: Boolean(activeUser.remember),
    };
    setActiveUser(updatedUser);

    // Also update the matching user inside 'vernon_accounts' so details persist after logout
    const accounts = getStoredAccounts();
    accounts.forEach(function (acc) {
      if (acc.email.toLowerCase() === activeUser.email.toLowerCase()) {
        acc.name = nextName;
        acc.phone = nextPhone;
        acc.address = nextAddress;
      }
    });
    saveStoredAccounts(accounts);

    // Refresh displayed name, monogram initials, and green confirmation message
    sessionHeading.textContent = nextName;
    if (profileAvatarEl) {
      profileAvatarEl.textContent = getInitials(nextName);
    }
    profileSuccessEl.textContent = 'Profile updated.';
    profileSuccessEl.hidden = false;

    clearTimeout(successTimer);
    successTimer = setTimeout(function () {
      profileSuccessEl.hidden = true;
    }, 3500);
  });

  /* --- 6. Order History Filters, Search & Expandable Details --- */

  ordersFilterGroup.addEventListener('click', function (event) {
    const pillBtn = event.target.closest('[data-payment-filter]');
    if (!pillBtn) return;

    activePaymentFilter = pillBtn.dataset.paymentFilter;

    const allPills = ordersFilterGroup.querySelectorAll('[data-payment-filter]');
    allPills.forEach(function (btn) {
      btn.classList.toggle('is-active', btn === pillBtn);
    });

    const activeUser = getActiveUser();
    if (activeUser) {
      renderOrdersHistory(getOrdersForUser(activeUser.email));
    }
  });

  orderSearchInput.addEventListener('input', function () {
    activeSearchQuery = orderSearchInput.value;
    const activeUser = getActiveUser();
    if (activeUser) {
      renderOrdersHistory(getOrdersForUser(activeUser.email));
    }
  });

  ordersListEl.addEventListener('click', function (event) {
    const toggleBtn = event.target.closest('[data-toggle-target]');
    if (!toggleBtn) return;

    const detailsEl = document.getElementById(toggleBtn.dataset.toggleTarget);
    if (!detailsEl) return;

    const willOpen = detailsEl.hidden;
    detailsEl.hidden = !willOpen;
    toggleBtn.textContent = willOpen ? 'Hide Details' : 'View Details';
  });

  /* --- 7. Sign In Form Validation & Submission --- */

  signInForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const emailInput = document.getElementById('signin-email');
    const passwordInput = document.getElementById('signin-password');
    const rememberInput = document.getElementById('signin-remember');
    const generalError = document.getElementById('signin-general-error');

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    let isValid = true;

    clearFieldError('signin-email', 'signin-email-error');
    clearFieldError('signin-password', 'signin-password-error');
    generalError.textContent = '';

    if (email === '') {
      showFieldError('signin-email', 'signin-email-error', 'Please enter your email address.');
      isValid = false;
    } else if (!isValidEmail(email)) {
      showFieldError('signin-email', 'signin-email-error', 'Please enter a valid email address (must include @ and .).');
      isValid = false;
    }

    if (password === '') {
      showFieldError('signin-password', 'signin-password-error', 'Please enter your password.');
      isValid = false;
    } else if (password.length < 6) {
      showFieldError('signin-password', 'signin-password-error', 'Password must be at least 6 characters.');
      isValid = false;
    }

    if (!isValid) return;

    const accounts = getStoredAccounts();
    const matchedAccount = accounts.find(function (acc) {
      return acc.email.toLowerCase() === email;
    });

    if (!matchedAccount) {
      generalError.textContent = 'No account found with that email. Use Create Account or demo@vernon.com.';
      return;
    }

    if (matchedAccount.password !== password) {
      showFieldError('signin-password', 'signin-password-error', 'Incorrect password. Please try again.');
      return;
    }

    setActiveUser({
      name: matchedAccount.name,
      email: matchedAccount.email,
      phone: matchedAccount.phone || '',
      address: matchedAccount.address || '',
      remember: rememberInput.checked,
    });

    signInForm.reset();
    renderAuthView();
  });

  /* --- 8. Create Account Form Validation & Submission --- */

  registerForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const nameInput = document.getElementById('register-name');
    const emailInput = document.getElementById('register-email');
    const passwordInput = document.getElementById('register-password');
    const confirmInput = document.getElementById('register-confirm');
    const generalError = document.getElementById('register-general-error');

    const fullName = nameInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;
    let isValid = true;

    clearFieldError('register-name', 'register-name-error');
    clearFieldError('register-email', 'register-email-error');
    clearFieldError('register-password', 'register-password-error');
    clearFieldError('register-confirm', 'register-confirm-error');
    generalError.textContent = '';

    if (fullName === '') {
      showFieldError('register-name', 'register-name-error', 'Please enter your full name.');
      isValid = false;
    }

    if (email === '') {
      showFieldError('register-email', 'register-email-error', 'Please enter your email address.');
      isValid = false;
    } else if (!isValidEmail(email)) {
      showFieldError('register-email', 'register-email-error', 'Please enter a valid email address (must include @ and .).');
      isValid = false;
    }

    if (password === '') {
      showFieldError('register-password', 'register-password-error', 'Please create a password.');
      isValid = false;
    } else if (password.length < 6) {
      showFieldError('register-password', 'register-password-error', 'Password must be at least 6 characters.');
      isValid = false;
    }

    if (confirmPassword === '') {
      showFieldError('register-confirm', 'register-confirm-error', 'Please confirm your password.');
      isValid = false;
    } else if (confirmPassword !== password) {
      showFieldError('register-confirm', 'register-confirm-error', 'Passwords do not match.');
      isValid = false;
    }

    if (!isValid) return;

    const accounts = getStoredAccounts();
    const alreadyExists = accounts.some(function (acc) {
      return acc.email.toLowerCase() === email;
    });

    if (alreadyExists) {
      showFieldError('register-email', 'register-email-error', 'An account with this email already exists. Please sign in.');
      return;
    }

    accounts.push({
      name: fullName,
      email: email,
      password: password,
      phone: '',
      address: '',
    });
    saveStoredAccounts(accounts);

    setActiveUser({
      name: fullName,
      email: email,
      phone: '',
      address: '',
      remember: true,
    });

    registerForm.reset();
    renderAuthView();
  });

  /* --- 9. Logout & Auto-Clear Input Errors --- */

  logoutBtn.addEventListener('click', function () {
    clearActiveUser();
    activePaymentFilter = 'all';
    activeSearchQuery = '';
    orderSearchInput.value = '';
    profileSuccessEl.hidden = true;
    renderAuthView();
    showTab('signin');
  });

  bindAutoClearError('signin-email', 'signin-email-error', 'signin-general-error');
  bindAutoClearError('signin-password', 'signin-password-error', 'signin-general-error');
  bindAutoClearError('register-name', 'register-name-error', 'register-general-error');
  bindAutoClearError('register-email', 'register-email-error', 'register-general-error');
  bindAutoClearError('register-password', 'register-password-error', 'register-general-error');
  bindAutoClearError('register-confirm', 'register-confirm-error', 'register-general-error');
  bindAutoClearError('profile-name', 'profile-name-error');
  bindAutoClearError('profile-phone', 'profile-phone-error');
  bindAutoClearError('profile-address', 'profile-address-error');

  // Ensure demo account exists and render the active screen
  getStoredAccounts();
  renderAuthView();
})();
