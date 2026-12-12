(() => {
    'use strict';

    const root = document.documentElement;
    const $ = (selector, scope = document) => scope.querySelector(selector);
    const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduceMotion = () => motionQuery.matches;
    const hasObserver = 'IntersectionObserver' in window;

    /* ---------- Theme (light / dark) ---------- */
    const themeToggle = $('#themeToggle');

    function syncThemeButton() {
        if (!themeToggle) return;
        const dark = root.getAttribute('data-theme') === 'dark';
        const icon = $('i', themeToggle);
        if (icon) icon.className = dark ? 'fas fa-sun' : 'fas fa-moon';
        themeToggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }

    if (themeToggle) {
        syncThemeButton();
        themeToggle.addEventListener('click', () => {
            const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            // The class only exists briefly so colours fade between themes.
            root.classList.add('theme-switching');
            root.setAttribute('data-theme', next);
            try { localStorage.setItem('theme', next); } catch (e) { /* storage may be blocked */ }
            syncThemeButton();
            window.setTimeout(() => root.classList.remove('theme-switching'), 450);
        });
    }

    /* ---------- Mobile navigation ---------- */
    const hamburger = $('#hamburger');
    const navLinks = $('#navLinks');

    function setMenu(open) {
        if (!hamburger || !navLinks) return;
        navLinks.classList.toggle('open', open);
        hamburger.setAttribute('aria-expanded', String(open));
        hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            setMenu(!navLinks.classList.contains('open'));
        });
        $$('a', navLinks).forEach(link => link.addEventListener('click', () => setMenu(false)));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') setMenu(false);
        });
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.navbar')) setMenu(false);
        });
    }

    // Placeholder links should not jump to the top of the page
    $$('a[href="#"]').forEach(link => link.addEventListener('click', e => e.preventDefault()));

    /* ---------- Contact form ---------- */
    const contactForm = $('#contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = contactForm.querySelector('input[type="text"]').value;
            const email = contactForm.querySelector('input[type="email"]').value;
            const message = contactForm.querySelector('textarea').value;

            const subject = encodeURIComponent(`Portfolio Contact from ${name}`);
            const body = encodeURIComponent(`${message}\r\n\r\nFrom: ${email}`);
            window.location.href = `mailto:sulaketarun0213@gmail.com?subject=${subject}&body=${body}`;

            contactForm.reset();
        });
    }

    /* ---------- Scroll reveal (runs once per element) ---------- */
    const revealTargets = $$('[data-reveal]');

    // Chip order inside each skill card, used for the one-after-another effect
    $$('.skill-items').forEach(group => {
        Array.from(group.children).forEach((chip, index) => chip.style.setProperty('--j', index));
    });

    if (!hasObserver || reduceMotion()) {
        revealTargets.forEach(el => el.classList.add('is-visible'));
    } else {
        const revealObserver = new IntersectionObserver((entries) => {
            // Items entering together (a row of cards) are staggered in reading order.
            const entering = entries
                .filter(entry => entry.isIntersecting)
                .sort((a, b) =>
                    a.boundingClientRect.top - b.boundingClientRect.top ||
                    a.boundingClientRect.left - b.boundingClientRect.left);

            entering.forEach((entry, index) => {
                const el = entry.target;
                el.style.setProperty('--d', `${Math.min(index, 5) * 90}ms`);
                el.classList.add('is-visible');
                revealObserver.unobserve(el);
            });
        }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });

        revealTargets.forEach(el => revealObserver.observe(el));
    }

    /* ---------- Count-up statistics ---------- */
    const counters = $$('[data-count]');

    function runCounter(el) {
        const end = Number(el.dataset.count);
        const suffix = el.dataset.suffix || '';
        const duration = 1200;
        const start = performance.now();

        const tick = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = `${Math.round(end * eased)}${suffix}`;
            if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    if (hasObserver && !reduceMotion()) {
        counters.forEach(el => { el.textContent = `0${el.dataset.suffix || ''}`; });

        const counterObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                counterObserver.unobserve(entry.target);
                window.setTimeout(() => runCounter(entry.target), 300);
            });
        }, { threshold: 0.6 });

        counters.forEach(el => counterObserver.observe(el));
    }

    /* ---------- Active navigation link ---------- */
    const navAnchors = $$('.nav-links a');

    function setActiveLink(id) {
        navAnchors.forEach(link => {
            const active = link.getAttribute('href') === `#${id}`;
            link.classList.toggle('active', active);
            if (active) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        });
    }

    if (hasObserver) {
        const linkedIds = new Set(navAnchors.map(link => link.getAttribute('href').slice(1)));
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                // Sections without a nav link keep the previous highlight.
                if (entry.isIntersecting && linkedIds.has(entry.target.id)) {
                    setActiveLink(entry.target.id);
                }
            });
        }, { rootMargin: '-40% 0px -55% 0px' });

        $$('section[id]').forEach(section => sectionObserver.observe(section));
    }

    /* ---------- Scroll-linked UI (navbar, back-to-top, timeline line) ---------- */
    const navbar = $('#navbar');
    const backToTop = $('#backToTop');
    const timeline = $('#timeline');
    let ticking = false;

    function updateTimeline() {
        if (!timeline) return;
        if (reduceMotion()) {
            timeline.style.setProperty('--p', 1);
            return;
        }
        const rect = timeline.getBoundingClientRect();
        const progress = (window.innerHeight * 0.65 - rect.top) / rect.height;
        timeline.style.setProperty('--p', Math.min(1, Math.max(0, progress)).toFixed(3));
    }

    function update() {
        ticking = false;
        const y = window.scrollY;
        if (navbar) navbar.classList.toggle('scrolled', y > 20);
        if (backToTop) backToTop.classList.toggle('show', y > 600);
        updateTimeline();
    }

    function requestUpdate() {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
        }
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    update();

    if (backToTop) {
        backToTop.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
        });
    }
})();
