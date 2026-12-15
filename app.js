(() => {
  'use strict';

  // Mobile Hamburger Menu
  const hamburgerBtn = document.getElementById('hamburger-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-nav-link');

  function setMenuOpen(isOpen) {
    if (!hamburgerBtn || !mobileMenu) return;
    hamburgerBtn.setAttribute('aria-expanded', String(isOpen));
    mobileMenu.hidden = !isOpen;
  }

  if (hamburgerBtn && mobileMenu) {
    hamburgerBtn.addEventListener('click', () => {
      const currentlyOpen = hamburgerBtn.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!currentlyOpen);
    });

    mobileLinks.forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && hamburgerBtn.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        hamburgerBtn.focus();
      }
    });
  }

  // Active Nav Link Highlighting on Scroll
  const navLinks = document.querySelectorAll('.nav-link[data-nav]');
  const sections = ['home', 'projects-about', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const activeId = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.dataset.nav === activeId);
          });
        });
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0 }
    );

    sections.forEach((section) => observer.observe(section));
  }

  // Scroll-Triggered Slide & Fade Animations
  const revealItems = document.querySelectorAll('[data-reveal]');

  if ('IntersectionObserver' in window && revealItems.length > 0) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // Top Header Scroll Progress Bar, Spotlight Mask & Stacking Card Depth
  const scrollProgress = document.getElementById('scroll-progress');
  const spotlightStage = document.getElementById('spotlight-stage');
  const spotlightSection = document.getElementById('projects-about');
  const heroCard = document.querySelector('.hero-card');
  const stackCards = Array.from(document.querySelectorAll('.stack-card'));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let progressTicking = false;

  function updateScrollEffects() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;

    if (scrollProgress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const percent = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      scrollProgress.style.width = `${percent.toFixed(2)}%`;
    }

    if (spotlightStage && spotlightSection) {
      if (prefersReducedMotion) {
        spotlightStage.style.setProperty('--spotlight', '150%');
      } else {
        const rect = spotlightSection.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const startY = vh * 0.96;
        const endY = vh * 0.18;
        const rawProgress = (startY - rect.top) / (startY - endY);
        const clamped = Math.max(0, Math.min(1, rawProgress));
        const radiusPercent = clamped * 150;
        spotlightStage.style.setProperty('--spotlight', `${radiusPercent.toFixed(2)}%`);
      }
    }

    if (heroCard && !prefersReducedMotion && heroCard.classList.contains('is-visible')) {
      const offset = Math.min(36, scrollTop * 0.06);
      heroCard.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
    }

    if (!prefersReducedMotion && stackCards.length > 1) {
      stackCards.forEach((card, index) => {
        if (!card.classList.contains('is-visible') && card.hasAttribute('data-reveal')) return;
        const nextCard = stackCards[index + 1];
        if (!nextCard) {
          card.style.transform = '';
          card.style.filter = '';
          return;
        }

        const cardRect = card.getBoundingClientRect();
        const nextRect = nextCard.getBoundingClientRect();
        const overlap = Math.max(0, Math.min(1, (cardRect.bottom - nextRect.top) / 260));
        const scale = 1 - overlap * 0.035;
        const brightness = 1 - overlap * 0.04;

        card.style.transform = `scale(${scale.toFixed(3)})`;
        card.style.filter = `brightness(${brightness.toFixed(3)})`;
      });
    }

    progressTicking = false;
  }

  if (scrollProgress || heroCard) {
    window.addEventListener(
      'scroll',
      () => {
        if (progressTicking) return;
        progressTicking = true;
        window.requestAnimationFrame(updateScrollEffects);
      },
      { passive: true }
    );
    updateScrollEffects();
  }

  // Interactive 3D Tilt & Spotlight Glare on Project Cards
  if (!prefersReducedMotion) {
    const projectCards = document.querySelectorAll('.project-card');
    projectCards.forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const rotateY = ((x / rect.width) - 0.5) * 7;
        const rotateX = ((y / rect.height) - 0.5) * -7;

        card.style.setProperty('--mouse-x', `${x.toFixed(1)}px`);
        card.style.setProperty('--mouse-y', `${y.toFixed(1)}px`);
        card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -4px, 0)`;
      });

      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  // Interactive 3D WebGL Tubes Background (threejs-components)
  const heroCanvas = document.getElementById('hero-canvas');
  const heroSection = document.getElementById('home');

  function randomColors(count) {
    return Array.from({ length: count }, () =>
      `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`
    );
  }

  async function initTubesBackground() {
    if (!heroCanvas || !heroSection || prefersReducedMotion) return;

    try {
      const module = await import(
        'https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js'
      );
      const TubesCursor = module.default;
      if (typeof TubesCursor !== 'function') return;

      const tubesApp = TubesCursor(heroCanvas, {
        tubes: {
          colors: ['#C6601F', '#2E6F73', '#7FB3B8'],
          lights: {
            intensity: 200,
            colors: ['#EADCC8', '#C6601F', '#7FB3B8', '#0F3D3E']
          }
        }
      });

      heroSection.addEventListener('click', (event) => {
        if (event.target.closest('a, button, input, textarea, select')) return;
        if (!tubesApp || !tubesApp.tubes) return;
        tubesApp.tubes.setColors(randomColors(3));
        tubesApp.tubes.setLightsColors(randomColors(4));
      });
    } catch (error) {
      console.error('Failed to load TubesCursor 3D background:', error);
    }
  }

  initTubesBackground();

  // One-Click Copy Email to Clipboard
  const copyBtn = document.getElementById('copy-email-btn');
  const copyBtnText = document.getElementById('copy-btn-text');
  let copyResetTimer = null;

  async function copyEmailToClipboard(email) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(email);
      return;
    }

    const tempInput = document.createElement('textarea');
    tempInput.value = email;
    tempInput.setAttribute('readonly', '');
    tempInput.style.position = 'absolute';
    tempInput.style.left = '-9999px';
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
  }

  if (copyBtn && copyBtnText) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'zainmurad26@gmail.com';
      try {
        await copyEmailToClipboard(email);
        copyBtn.classList.add('is-copied');
        copyBtnText.textContent = 'Copied!';
        clearTimeout(copyResetTimer);
        copyResetTimer = setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtnText.textContent = 'Copy';
        }, 2000);
      } catch {
        copyBtnText.textContent = 'Copy failed';
      }
    });
  }

  // Contact Form Validation & Submission Feedback
  const contactForm = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');

  if (contactForm && formStatus) {
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const name = contactForm.elements.name.value.trim();
      const email = contactForm.elements.email.value.trim();
      const message = contactForm.elements.message.value.trim();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!name || !email || !message) {
        formStatus.textContent = 'Please fill in your name, email, and message.';
        formStatus.classList.add('is-error');
        return;
      }

      if (!emailPattern.test(email)) {
        formStatus.textContent = 'Please enter a valid email address.';
        formStatus.classList.add('is-error');
        return;
      }

      formStatus.classList.remove('is-error');
      formStatus.textContent = `Thanks, ${name}! Your message has been prepared for Zain Murad.`;
      contactForm.reset();
    });
  }
})();
