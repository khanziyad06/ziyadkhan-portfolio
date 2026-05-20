const API = '';

// ── Utilities ──
function $(sel, root = document) {
  return root.querySelector(sel);
}
function $$(sel, root = document) {
  return [...root.querySelectorAll(sel)];
}

function showToast(message, type = 'success') {
  let toast = $('#toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  toast.className = `toast toast-${type} toast-show`;
  toast.textContent = message;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('toast-show'), 4200);
}

function observeReveals(root = document) {
  const opts = { threshold: 0.12, rootMargin: '0px 0px -40px 0px' };
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      if (entry.target.classList.contains('reveal')) {
        entry.target.classList.add('visible');
      }
      if (entry.target.classList.contains('skill-fill')) {
        const w = entry.target.getAttribute('data-width');
        entry.target.style.width = `${w}%`;
      }
      obs.unobserve(entry.target);
    });
  }, opts);

  root.querySelectorAll('.reveal, .skill-fill').forEach((el) => {
    if (!el.dataset.observed) {
      el.dataset.observed = '1';
      obs.observe(el);
    }
  });
}

// ── Nav ──
function toggleMenu() {
  $('#nav-links').classList.toggle('open');
  $('.hamburger')?.classList.toggle('active');
}
function closeMenu() {
  $('#nav-links').classList.remove('open');
  $('.hamburger')?.classList.remove('active');
}
window.toggleMenu = toggleMenu;
window.closeMenu = closeMenu;

function initScrollSpy() {
  const sections = $$('section[id]');
  const links = $$('.nav-links a');

  const onScroll = () => {
    const scrollY = window.scrollY + 120;
    let current = 'hero';
    sections.forEach((sec) => {
      if (scrollY >= sec.offsetTop) current = sec.id;
    });
    links.forEach((a) => {
      const href = a.getAttribute('href')?.slice(1);
      a.classList.toggle('active', href === current);
    });

    const nav = $('#navbar');
    nav?.classList.toggle('nav-scrolled', window.scrollY > 40);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// ── Animated counters ──
function animateCounter(el, target, duration = 1400) {
  const start = performance.now();
  const from = 0;
  const suffix = el.dataset.suffix ?? '';
  const tick = (now) => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (target - from) * eased) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function initStatCounters() {
  const cards = $$('.stat-card .stat-num[data-count]');
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.dataset.count, 10);
        animateCounter(el, target);
        obs.unobserve(el);
      });
    },
    { threshold: 0.5 }
  );
  cards.forEach((c) => obs.observe(c));
}

// ── Projects (from database) ──
const PROJECT_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'fullstack', label: 'Full Stack' },
  { id: 'frontend', label: 'Frontend' },
  { id: 'data', label: 'Data / ML' },
  { id: 'hardware', label: 'Hardware' },
];

function tagClass(tag) {
  const purple = ['EJS', 'Bootstrap', 'HTML', 'CSS', 'JavaScript', 'HTML/CSS/JS', 'Weather API'];
  return purple.includes(tag) ? 'tag tag-p' : 'tag';
}

function renderProjectCard(p, index) {
  const tagsHtml = p.tags.map((t) => `<span class="${tagClass(t)}">${t}</span>`).join('');
  return `
    <article class="project-card reveal" data-id="${p.id}" style="transition-delay: ${index * 0.08}s">
      <div class="project-icon">${p.icon}</div>
      <h3 class="project-title">${p.title}</h3>
      <p class="project-desc">${p.description}</p>
      <div class="project-tags">${tagsHtml}</div>
      <button type="button" class="project-expand" aria-label="View details">Details →</button>
    </article>
  `;
}

async function loadProjects(category = 'all') {
  const grid = $('#projects-grid');
  if (!grid) return;

  grid.classList.add('loading');
  try {
    const q = category === 'all' ? '' : `?category=${category}`;
    const res = await fetch(`${API}/api/projects${q}`);
    if (!res.ok) throw new Error('Failed to load projects');
    const projects = await res.json();

    grid.innerHTML = projects.map(renderProjectCard).join('');
    grid.classList.remove('loading');

    observeReveals(grid);
    bindProjectModals();
  } catch {
    grid.classList.remove('loading');
    grid.innerHTML = `<p class="load-error reveal visible">Could not load projects. Start the server with <code>npm start</code>.</p>`;
  }
}

function bindProjectModals() {
  $$('.project-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.project-expand') || e.target === card) {
        openProjectModal(card);
      }
    });
  });
}

function openProjectModal(card) {
  const title = $('.project-title', card)?.textContent;
  const desc = $('.project-desc', card)?.textContent;
  const icon = $('.project-icon', card)?.textContent;
  const tags = $$('.project-tags .tag', card)
    .map((t) => t.textContent)
    .join(' · ');

  let modal = $('#project-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'project-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-panel" role="dialog" aria-modal="true">
        <button type="button" class="modal-close" aria-label="Close">&times;</button>
        <div class="modal-icon"></div>
        <h3 class="modal-title"></h3>
        <p class="modal-desc"></p>
        <p class="modal-tags"></p>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('.modal-close')) closeProjectModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeProjectModal();
    });
  }

  $('.modal-icon', modal).textContent = icon;
  $('.modal-title', modal).textContent = title;
  $('.modal-desc', modal).textContent = desc;
  $('.modal-tags', modal).textContent = tags;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeProjectModal() {
  const modal = $('#project-modal');
  modal?.classList.remove('open');
  document.body.style.overflow = '';
}

function initProjectFilters() {
  const bar = $('#project-filters');
  if (!bar) return;

  bar.innerHTML = PROJECT_FILTERS.map(
    (f) => `<button type="button" class="filter-btn${f.id === 'all' ? ' active' : ''}" data-filter="${f.id}">${f.label}</button>`
  ).join('');

  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    $$('.filter-btn', bar).forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    loadProjects(btn.dataset.filter);
  });

  loadProjects('all');
}

// ── Experience & certifications from API ──
async function loadExperience() {
  const timeline = $('#experience-timeline');
  if (!timeline) return;

  try {
    const res = await fetch(`${API}/api/experience`);
    if (!res.ok) return;
    const items = await res.json();
    timeline.innerHTML = items
      .map(
        (exp) => `
      <div class="timeline-item reveal">
        <div class="exp-card">
          <div class="exp-header">
            <span class="exp-role">${exp.role}</span>
            <span class="exp-date">${exp.date_range}</span>
          </div>
          <div class="exp-company">${exp.company}</div>
          <ul class="exp-points">
            ${exp.points.map((pt) => `<li>${pt}</li>`).join('')}
          </ul>
        </div>
      </div>`
      )
      .join('');
    observeReveals(timeline);
  } catch {
    /* static HTML fallback remains if fetch fails before server */
  }
}

async function loadCertifications() {
  const grid = $('#cert-grid');
  if (!grid) return;

  try {
    const res = await fetch(`${API}/api/certifications`);
    if (!res.ok) return;
    const certs = await res.json();
    grid.innerHTML = certs
      .map(
        (c) => `
      <div class="cert-card reveal">
        <div class="cert-icon">${c.icon}</div>
        <div>
          <div class="cert-name">${c.name}</div>
          <div class="cert-date">${c.issuer_date}</div>
        </div>
      </div>`
      )
      .join('');
    observeReveals(grid);
  } catch {
    /* keep static content */
  }
}

async function loadSiteStats() {
  try {
    await fetch(`${API}/api/stats/view`, { method: 'POST' });
    const res = await fetch(`${API}/api/stats`);
    if (!res.ok) return;
    const stats = await res.json();
    const viewEl = $('#stat-views');
    if (viewEl) viewEl.textContent = stats.pageViews;
    const msgEl = $('#stat-messages');
    if (msgEl) msgEl.textContent = stats.messageCount;
  } catch {
    /* offline */
  }
}

// ── Contact form ──
function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('.form-submit');
    const payload = {
      name: $('#name', form).value,
      email: $('#email', form).value,
      message: $('#message', form).value,
    };

    btn.disabled = true;
    btn.classList.add('sending');
    btn.textContent = 'TRANSMITTING...';

    try {
      const res = await fetch(`${API}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Send failed');

      form.reset();
      form.classList.add('sent-success');
      showToast(data.message, 'success');
      setTimeout(() => form.classList.remove('sent-success'), 2000);
    } catch (err) {
      showToast(err.message || 'Could not send message. Is the server running?', 'error');
    } finally {
      btn.disabled = false;
      btn.classList.remove('sending');
      btn.textContent = 'SEND INTEL';
    }
  });
}

// ── Typewriter ──
function initTypewriter() {
  const words = ['Full Stack Developer', 'Data Analyst', 'Problem Solver'];
  let wordIdx = 0;
  let charIdx = 0;
  let isDeleting = false;
  const targetEl = $('#typewriter');
  if (!targetEl) return;

  function type() {
    const currentWord = words[wordIdx];
    if (isDeleting) {
      targetEl.textContent = currentWord.substring(0, charIdx - 1);
      charIdx--;
    } else {
      targetEl.textContent = currentWord.substring(0, charIdx + 1);
      charIdx++;
    }

    let typeSpeed = isDeleting ? 40 : 90;
    if (!isDeleting && charIdx === currentWord.length) {
      typeSpeed = 1600;
      isDeleting = true;
    } else if (isDeleting && charIdx === 0) {
      isDeleting = false;
      wordIdx = (wordIdx + 1) % words.length;
      typeSpeed = 400;
    }
    setTimeout(type, typeSpeed);
  }
  setTimeout(type, 1000);
}

// ── Magnetic buttons ──
function initMagneticButtons() {
  $$('.btn, .form-submit').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

// ── Boot ──
document.addEventListener('DOMContentLoaded', () => {
  observeReveals();
  initScrollSpy();
  initStatCounters();
  initProjectFilters();
  loadExperience();
  loadCertifications();
  loadSiteStats();
  initContactForm();
  initTypewriter();
  initMagneticButtons();
});
