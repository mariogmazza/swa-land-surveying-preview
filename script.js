/**
 * SWA website
 * Mobile navigation, desktop service index, county outline draw,
 * service-to-form prefill, and quote form validation.
 */
(function () {
  'use strict';

  var navToggle = document.getElementById('nav-toggle');
  var navSheet = document.getElementById('nav-sheet');
  var navClose = document.getElementById('nav-close');
  var navLinks = navSheet ? navSheet.querySelectorAll('a[href]') : [];
  var contactForm = document.getElementById('contact-form');
  var toast = document.getElementById('toast');
  var toastText = document.getElementById('toast-text');
  var toastTimer = null;

  /* ==========================================================================
     Mobile navigation sheet
     ========================================================================== */
  function openSheet() {
    if (!navSheet || !navToggle) return;
    navSheet.classList.add('is-open');
    navSheet.setAttribute('aria-hidden', 'false');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    window.setTimeout(function () { if (navClose) navClose.focus(); }, 50);
  }

  function closeSheet(returnFocus) {
    if (!navSheet || !navToggle) return;
    var wasOpen = navSheet.classList.contains('is-open');
    navSheet.classList.remove('is-open');
    navSheet.setAttribute('aria-hidden', 'true');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (wasOpen && returnFocus) navToggle.focus();
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      if (navSheet.classList.contains('is-open')) closeSheet(true);
      else openSheet();
    });
  }
  if (navClose) navClose.addEventListener('click', function () { closeSheet(true); });

  navLinks.forEach(function (link) {
    link.addEventListener('click', function () { closeSheet(false); });
  });

  document.addEventListener('keydown', function (e) {
    if (!navSheet || !navSheet.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
      closeSheet(true);
      return;
    }

    if (e.key === 'Tab') {
      var focusable = navSheet.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"])');
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  var wide = window.matchMedia('(min-width: 720px)');
  function handleWide(e) {
    if (e.matches) closeSheet(false);
  }
  if (wide.addEventListener) wide.addEventListener('change', handleWide);
  else if (wide.addListener) wide.addListener(handleWide);

  /* ==========================================================================
     Services: accordion on mobile, all rows open on desktop
     ========================================================================== */
  var serviceRows = Array.prototype.slice.call(document.querySelectorAll('.service-row'));
  var desktop = window.matchMedia('(min-width: 1024px)');

  function applyServiceMode(matches) {
    serviceRows.forEach(function (row) {
      if (matches) row.setAttribute('open', '');
      else row.removeAttribute('open');
    });
  }
  applyServiceMode(desktop.matches);

  function handleDesktop(e) { applyServiceMode(e.matches); }
  if (desktop.addEventListener) desktop.addEventListener('change', handleDesktop);
  else if (desktop.addListener) desktop.addListener(handleDesktop);

  /* ==========================================================================
     County outline draw, once
     ========================================================================== */
  var mapCards = Array.prototype.slice.call(document.querySelectorAll('.map-card'));
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  mapCards.forEach(function (card) {
    var paths = card.querySelectorAll('.county');
    Array.prototype.forEach.call(paths, function (path) {
      if (typeof path.getTotalLength !== 'function') return;
      var length = path.getTotalLength();
      path.style.setProperty('--path-len', length.toFixed(1));
    });
  });

  function drawCard(card) {
    card.classList.add('is-drawn');
  }

  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    mapCards.forEach(drawCard);
  } else {
    var mapObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          drawCard(entry.target);
          mapObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });
    mapCards.forEach(function (card) { mapObserver.observe(card); });
  }

  /* ==========================================================================
     Service quote links prefill the form
     ========================================================================== */
  var serviceSelect = document.getElementById('service');

  Array.prototype.forEach.call(document.querySelectorAll('[data-service]'), function (link) {
    link.addEventListener('click', function () {
      if (!serviceSelect) return;
      var value = link.getAttribute('data-service');
      var exists = Array.prototype.some.call(serviceSelect.options, function (option) {
        return option.value === value;
      });
      if (!exists) return;
      serviceSelect.value = value;
      serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });

  /* ==========================================================================
     Service area: list row highlights its town dot
     ========================================================================== */
  if (window.matchMedia('(hover: hover)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('.town[data-town]'), function (row) {
      var dot = document.querySelector('.map-dot[data-dot="' + row.getAttribute('data-town') + '"]');
      if (!dot) return;
      row.addEventListener('mouseenter', function () { dot.classList.add('is-active'); });
      row.addEventListener('mouseleave', function () { dot.classList.remove('is-active'); });
    });
  }

  /* ==========================================================================
     Toast
     ========================================================================== */
  function showToast(message) {
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 6000);
  }

  /* ==========================================================================
     Quote form validation
     ========================================================================== */
  var validators = {
    required: function (value) { return value.trim() !== ''; },
    email: function (value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()); },
    phone: function (value) { return /^[\d\s\-()+.]{10,}$/.test(value.trim()); },
    minLength: function (value, min) { return value.trim().length >= min; }
  };

  var fieldRules = {
    firstName: [validators.required],
    lastName: [validators.required],
    email: [validators.required, validators.email],
    phone: [validators.required, validators.phone],
    service: [validators.required],
    propertyAddress: [validators.required, function (v) { return validators.minLength(v, 5); }],
    message: [validators.required, function (v) { return validators.minLength(v, 20); }]
  };

  var errorMessages = {
    firstName: 'First name is required',
    lastName: 'Last name is required',
    email: 'Please enter a valid email address',
    phone: 'Please enter a valid phone number',
    service: 'Please select a service',
    propertyAddress: 'Please enter the property address',
    message: 'Please describe your project (at least 20 characters)'
  };

  var idMap = {
    firstName: 'first-name',
    lastName: 'last-name',
    email: 'email',
    phone: 'phone',
    service: 'service',
    propertyAddress: 'property-address',
    message: 'message'
  };

  function fieldId(name) { return idMap[name] || name; }

  function validateField(name, value) {
    var rules = fieldRules[name];
    if (!rules) return { valid: true, message: '' };
    for (var i = 0; i < rules.length; i += 1) {
      if (!rules[i](value)) return { valid: false, message: errorMessages[name] };
    }
    return { valid: true, message: '' };
  }

  function showFieldError(name, message) {
    var input = document.getElementById(fieldId(name));
    var errorEl = document.getElementById(fieldId(name) + '-error');
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.classList.add('is-invalid');
    }
    if (errorEl) errorEl.textContent = message;
  }

  function clearFieldError(name) {
    var input = document.getElementById(fieldId(name));
    var errorEl = document.getElementById(fieldId(name) + '-error');
    if (input) {
      input.removeAttribute('aria-invalid');
      input.classList.remove('is-invalid');
    }
    if (errorEl) errorEl.textContent = '';
  }

  function validateForm(formData) {
    var isValid = true;
    var firstInvalid = null;

    Object.keys(fieldRules).forEach(function (name) {
      var value = formData.get(name);
      var result = validateField(name, value == null ? '' : String(value));
      if (!result.valid) {
        isValid = false;
        showFieldError(name, result.message);
        if (!firstInvalid) firstInvalid = document.getElementById(fieldId(name));
      } else {
        clearFieldError(name);
      }
    });

    if (firstInvalid && typeof firstInvalid.focus === 'function') firstInvalid.focus();
    return isValid;
  }

  if (contactForm) {
    var fields = contactForm.querySelectorAll('input, select, textarea');

    Array.prototype.forEach.call(fields, function (field) {
      if (!field.name || !fieldRules[field.name]) return;

      field.addEventListener('blur', function () {
        var result = validateField(field.name, field.value);
        if (!result.valid) showFieldError(field.name, result.message);
        else clearFieldError(field.name);
      });

      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') {
          var result = validateField(field.name, field.value);
          if (result.valid) clearFieldError(field.name);
        }
      });
    });

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var formData = new FormData(contactForm);

      if (!validateForm(formData)) {
        showToast('Please fix the highlighted fields.');
        return;
      }

      var lines = [
        'Name: ' + formData.get('firstName') + ' ' + formData.get('lastName'),
        'Email: ' + formData.get('email'),
        'Phone: ' + formData.get('phone'),
        'Service: ' + serviceSelect.options[serviceSelect.selectedIndex].text,
        'Property address: ' + formData.get('propertyAddress'),
        '',
        'Project details:',
        String(formData.get('message'))
      ];

      var mailto = 'mailto:info.swa@gmail.com'
        + '?subject=' + encodeURIComponent('Quote request from the SWA website')
        + '&body=' + encodeURIComponent(lines.join('\n'));

      showToast('Opening your email app. You can also call (386) 437-2363.');
      window.location.href = mailto;
    });
  }
})();
