(() => {
  'use strict';

  const doc = document.documentElement;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const motionOK = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const hasIO = 'IntersectionObserver' in window;

  /* Появление блоков при прокрутке. Текст не прячется: двигаются фото, линии, иконки и блоки целиком. */
  const revealTargets = $$('[data-reveal]');
  if (hasIO && motionOK) {
    $$('.weeks .wk').forEach((bar, index) => bar.style.setProperty('--d', `${(index % 12) * 45 + Math.floor(index / 12) * 120}ms`));
    $$('.timeline li').forEach((item, index) => item.style.setProperty('--d', `${index * 110}ms`));
    $$('.part').forEach((panel) => $$('.part-item', panel).forEach((item, index) => item.style.setProperty('--d', `${0.2 + index * 0.14}s`)));
    $$('.case-tags li').forEach((tag, index) => tag.style.setProperty('--d', `${0.45 + index * 0.12}s`));
    $$('.formula li').forEach((step, index) => step.style.setProperty('--i', index));
    $$('.cases li').forEach((row, index) => row.style.setProperty('--d', `${index * 90}ms`));
    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    revealTargets.forEach((target) => revealObserver.observe(target));
    doc.classList.add('reveal-ready');
  } else {
    revealTargets.forEach((target) => target.classList.add('is-in'));
  }

  /* Разделы ниже первого экрана рисуются отложенно (content-visibility: auto) и до отрисовки имеют примерную высоту.
     Перед первым переходом по якорю дорисовываем их все, иначе браузер считает позицию по примерной высоте и промахивается. */
  const deferredSections = $$('.problem, .value, .included, .life, .process, .outcomes, .coach, .results, .packages, .faq, .start, .footer');
  let allRendered = false;
  function renderAllSections() {
    if (allRendered) return;
    allRendered = true;
    deferredSections.forEach((section) => section.classList.add('is-rendered'));
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (link && link.getAttribute('href').length > 1) renderAllSections();
  }, true);
  const hashTarget = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (hashTarget) {
    renderAllSections();
    requestAnimationFrame(() => hashTarget.scrollIntoView());
  }

  /* Шапка, прогресс прокрутки, шкала шагов и лёгкий параллакс портрета */
  const header = $('[data-header]');
  const progressBar = $('.scroll-progress span');
  const steps = $('[data-steps]');
  const stepItems = steps ? $$('.step', steps) : [];
  const heroImage = $('.hero-figure img');
  const wideScreen = window.matchMedia('(min-width: 64rem)');
  let frame = 0;
  /* Шаги замеряются, только когда раздел «Процесс» рядом с экраном: иначе замер заставил бы браузер
     раскладывать отложенный раздел (content-visibility: auto) раньше времени */
  let stepsNear = !hasIO;
  if (steps && hasIO) {
    new IntersectionObserver(([entry]) => {
      stepsNear = entry.isIntersecting;
      if (stepsNear) requestUpdate();
    }, { rootMargin: '25% 0px' }).observe(steps.closest('section') || steps);
  }

  function updateSteps() {
    if (!steps || !stepsNear) return;
    const anchor = window.innerHeight * 0.55;
    const rect = steps.getBoundingClientRect();
    const fill = Math.min(1, Math.max(0, (anchor - rect.top) / rect.height));
    steps.style.setProperty('--fill', fill.toFixed(4));
    for (const item of stepItems) {
      item.classList.toggle('is-passed', item.getBoundingClientRect().top + 24 < anchor);
    }
  }

  function onScroll() {
    frame = 0;
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    const max = doc.scrollHeight - window.innerHeight;
    progressBar.style.setProperty('--progress', max > 0 ? (y / max).toFixed(4) : '0');
    updateSteps();
    if (motionOK && heroImage && wideScreen.matches && y < window.innerHeight * 1.2) {
      heroImage.style.translate = `0 ${(y * 0.08).toFixed(1)}px`;
    }
  }

  const requestUpdate = () => { if (!frame) frame = requestAnimationFrame(onScroll); };
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  onScroll();

  /* Мобильное меню */
  const menuButton = $('.menu-toggle');
  const menu = $('#mobile-menu');
  const menuBackground = [$('#main'), $('.footer'), $('.mobile-cta')];

  function setMenu(open) {
    menu.hidden = !open;
    doc.classList.toggle('menu-open', open);
    header.classList.toggle('is-menu', open);
    menuBackground.forEach((element) => { if (element) element.inert = open; });
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }

  menuButton.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      setMenu(false);
      menuButton.focus();
    }
  });
  window.matchMedia('(min-width: 75rem)').addEventListener('change', (event) => {
    if (event.matches && !menu.hidden) setMenu(false);
  });

  /* Активный пункт навигации */
  const navLinks = $$('.site-nav a');
  if (hasIO) {
    const navObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const link = navLinks.find((item) => item.getAttribute('href') === `#${entry.target.id}`);
        if (!link) continue;
        if (entry.isIntersecting) {
          navLinks.forEach((item) => item.removeAttribute('aria-current'));
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach((link) => {
      const section = document.getElementById(link.getAttribute('href').slice(1));
      if (section) navObserver.observe(section);
    });
  }

  /* Короткая форма: цель и пакет передаются скрытыми полями и видны как плашка «Интересует» */
  const goalInput = $('#lead-goal');
  const formatInput = $('#lead-format');
  const choice = $('#lead-choice');
  const choiceText = $('#lead-choice-text');
  const defaults = { goal: goalInput.value, format: formatInput.value };
  const picked = { goal: '', format: '' };

  function renderChoice(highlight) {
    const parts = [picked.goal, picked.format].filter(Boolean);
    choice.hidden = parts.length === 0;
    /* Каждая часть не рвётся внутри, перенос только между целью и пакетом */
    choiceText.replaceChildren(...parts.flatMap((part, index) => {
      const span = document.createElement('span');
      span.textContent = part;
      return index ? [' · ', span] : [span];
    }));
    if (highlight && parts.length) {
      choice.classList.remove('is-flash');
      void choice.offsetWidth;
      choice.classList.add('is-flash');
    }
  }

  function resetChoice() {
    picked.goal = '';
    picked.format = '';
    goalInput.value = defaults.goal;
    formatInput.value = defaults.format;
    renderChoice(false);
  }

  $$('[data-goal-choice]').forEach((link) => link.addEventListener('click', () => {
    goalInput.value = link.dataset.goalChoice;
    picked.goal = $('.goal-title', link).textContent.trim();
    renderChoice(true);
  }));
  $$('[data-package]').forEach((link) => link.addEventListener('click', () => {
    formatInput.value = link.dataset.package;
    picked.format = link.dataset.packageLabel || link.dataset.package;
    renderChoice(true);
  }));
  $('#lead-choice-clear').addEventListener('click', resetChoice);

  /* Телефон или email */
  const method = $('#contact-method');
  const contact = $('#contact-value');
  const contactLabel = $('#contact-value-label');
  const nameField = $('#contact-name');

  function syncContactField() {
    const email = method.value === 'email';
    contact.type = email ? 'email' : 'tel';
    contact.name = email ? 'email' : 'phone';
    contact.inputMode = email ? 'email' : 'tel';
    contact.autocomplete = email ? 'email' : 'tel';
    contact.placeholder = email ? 'you@example.ru' : '+7 (999) 123-45-67';
    contactLabel.textContent = email ? 'Ваш email' : 'Номер телефона';
    contact.setCustomValidity('');
  }
  method.addEventListener('change', syncContactField);
  [nameField, contact].forEach((field) => field.addEventListener('input', () => field.setCustomValidity('')));
  syncContactField();

  /* Демонстрационная отправка: в концепте заявка никуда не уходит */
  const form = $('#contact-form');
  const status = $('#form-status');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (nameField.value.trim().length < 2) nameField.setCustomValidity('Пожалуйста, укажите ваше имя.');
    /* Те же правила, что у сервера в Сайт/app/api/leads/validation.mjs */
    const value = contact.value.trim();
    if (method.value === 'phone') {
      const digits = value.replace(/\D/g, '');
      if (!/^[+\d()\s.-]+$/.test(value) || digits.length < 7 || digits.length > 15) {
        contact.setCustomValidity('Укажите номер телефона с кодом города или страны.');
      }
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      contact.setCustomValidity('Укажите email в формате name@example.ru.');
    }
    if (!form.reportValidity()) return;
    status.className = 'form-status is-success';
    status.textContent = 'Это демонстрационная версия, поэтому заявка не отправлена. На сайте она сохранится, и Александр свяжется с вами.';
  });

  /* Документы об обучении */
  const dialog = $('#cert-dialog');
  const dialogImage = $('#cert-dialog-image');
  const dialogTitle = $('#cert-dialog-title');
  $$('[data-cert]').forEach((button) => button.addEventListener('click', () => {
    const image = $('img', button);
    dialogImage.src = button.dataset.full || image.currentSrc || image.src;
    dialogImage.alt = button.dataset.title;
    dialogTitle.textContent = button.dataset.title;
    dialog.showModal();
  }));
  $$('[data-close]', dialog).forEach((button) => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });

  /* Кнопка заявки на телефоне прячется, пока видны кнопки первого экрана, форма или подвал */
  const mobileCta = $('.mobile-cta');
  if (mobileCta && hasIO) {
    mobileCta.classList.add('is-hidden');
    const visible = new Map();
    const ctaObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) visible.set(entry.target, entry.isIntersecting);
      mobileCta.classList.toggle('is-hidden', [...visible.values()].some(Boolean));
    }, { threshold: 0.05 });
    [$('.hero-actions'), $('#start'), $('.footer')].forEach((section) => { if (section) ctaObserver.observe(section); });
  }

  $$('[data-year]').forEach((element) => { element.textContent = String(new Date().getFullYear()); });
})();
