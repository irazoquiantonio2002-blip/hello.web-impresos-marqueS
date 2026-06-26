/* ============================================================
   IMPRESOS MARQUES — main.js
   Big Tech level · 100% Vanilla JavaScript · Zero dependencies
   Técnicas: rAF, IntersectionObserver, CSS transitions,
             Canvas 2D particles, Mouse parallax
============================================================ */

'use strict';

/* ============================================================
   1. LOADER PREMIUM
   Arc SVG + progress bar + fade out con reveal del hero
============================================================ */
const Loader = (() => {
  const loader  = document.getElementById('site-loader');
  const arc     = document.getElementById('loader-arc');
  const bar     = document.getElementById('loader-bar');
  const body    = document.body;

  // Total circumference of r=35 circle ≈ 219.9
  const CIRC = 2 * Math.PI * 35;

  let progress = 0;
  let rafId    = null;

  function setProgress(pct) {
    // Bar fill
    if (bar) bar.style.width = pct + '%';

    // SVG arc (stroke-dashoffset from CIRC → 0)
    if (arc) {
      const offset = CIRC - (CIRC * pct / 100);
      arc.style.strokeDashoffset = offset;
    }
  }

  function tick() {
    // Accelerate near start, slow near end (ease-out feel)
    const step = progress < 60
      ? 1.8
      : progress < 85
        ? 0.9
        : 0.4;

    progress = Math.min(progress + step, 99);
    setProgress(progress);

    if (progress < 99) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function finish() {
    cancelAnimationFrame(rafId);
    setProgress(100);

    setTimeout(() => {
      if (!loader) return;

      // Muestra el hero de inmediato, la cortina cubre mientras sube
      body.classList.add('page-ready');

      requestAnimationFrame(() => {
        // Siguiente frame: sube la cortina
        loader.classList.add('loader-exit');

        // Animaciones del hero arrancan a mitad de la cortina — efecto dramático
        setTimeout(() => HeroAnimations.start(), 280);

        // Elimina el loader tras completar la transición (820ms + buffer)
        setTimeout(() => loader.remove(), 920);
      });
    }, 300);
  }

  function init() {
    setProgress(0);
    rafId = requestAnimationFrame(tick);

    // Finish when page is fully loaded
    if (document.readyState === 'complete') {
      setTimeout(finish, 600);
    } else {
      window.addEventListener('load', () => setTimeout(finish, 400));
    }
  }

  return { init };
})();


/* ============================================================
   2. HERO ANIMATIONS
   Entrada secuencial sin librerías: setTimeout + CSS transitions
   El delay total está diseñado para máximo impacto visual
============================================================ */
const HeroAnimations = (() => {

  // Stagger helper — añade la clase que activa la CSS transition
  function reveal(selector, delay = 0) {
    const el = typeof selector === 'string'
      ? document.querySelector(selector)
      : selector;
    if (!el) return;
    setTimeout(() => el.classList.add('animate-in'), delay);
  }

  // Split title into individual words for staggered reveal
  function splitHeroTitle() {
    const title = document.getElementById('h-title');
    if (!title) return;

    function wrapTextNodes(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        if (!text.trim()) return;
        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach(part => {
          if (/\s+/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else if (part) {
            const span = document.createElement('span');
            span.className = 'word';
            span.textContent = part;
            frag.appendChild(span);
          }
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains('hero-title-accent')) {
        // Don't enter hero-title-accent: background-clip:text breaks on nested spans.
        // Instead treat the whole element as one animatable word.
        Array.from(node.childNodes).forEach(wrapTextNodes);
      } else if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('hero-title-accent')) {
        node.classList.add('word');
      }
    }

    wrapTextNodes(title);
  }

  function animateWords() {
    const words = document.querySelectorAll('#h-title .word');
    words.forEach((w, i) => {
      setTimeout(() => w.classList.add('animate-in'), 300 + i * 80);
    });
  }

  function start() {
    splitHeroTitle();

    // Sequence — delays tuned for Big Tech feel
    reveal('#h-badge',  150);
    animateWords();
    TextScramble.run();   // scramble effect synced with word reveals
    reveal('#h-sub',    700);
    reveal('#h-ctas',   950);
    reveal('#h-trust', 1150);
    reveal('#fc-1',    1350);
    reveal('#fc-2',    1500);
  }

  return { start };
})();


/* ============================================================
   3. CANVAS PARTICLE SYSTEM
   Ink drops flotantes en el hero — rAF loop nativo
============================================================ */
const ParticleSystem = (() => {
  const COLORS = [
    'rgba(245,197,0,',
    'rgba(212,43,43,',
    'rgba(0,174,239,',
    'rgba(255,255,255,',
    'rgba(27,42,107,',
  ];

  let canvas, ctx, particles = [], rafId, W, H;

  class Particle {
    constructor() { this.reset(true); }

    reset(init = false) {
      this.x     = Math.random() * W;
      this.y     = init ? Math.random() * H : H + 20;
      this.r     = Math.random() * 5 + 2;
      this.vx    = (Math.random() - 0.5) * 0.6;
      this.vy    = -(Math.random() * 0.8 + 0.3);
      this.alpha = 0;
      this.maxA  = Math.random() * 0.4 + 0.08;
      this.life  = 0;
      this.maxLife = Math.random() * 220 + 160;
      this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      this.shape = Math.random() > 0.6 ? 'drop' : 'circle';
    }

    update() {
      this.life++;
      this.x += this.vx + Math.sin(this.life * 0.03) * 0.3;
      this.y += this.vy;

      // Fade in / out
      const half = this.maxLife * 0.35;
      if (this.life < half) {
        this.alpha = (this.life / half) * this.maxA;
      } else {
        this.alpha = this.maxA * (1 - (this.life - half) / (this.maxLife - half));
      }

      if (this.life >= this.maxLife || this.y < -20) this.reset();
    }

    draw() {
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.fillStyle   = this.color + this.alpha + ')';

      if (this.shape === 'drop') {
        // Teardrop shape
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, this.r * 0.6, this.r, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function resize() {
    const hero = document.querySelector('.hero-section');
    if (!hero || !canvas) return;
    W = canvas.width  = hero.offsetWidth;
    H = canvas.height = hero.offsetHeight;
  }

  function loop() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => { p.update(); p.draw(); });
    rafId = requestAnimationFrame(loop);
  }

  function init() {
    canvas = document.getElementById('heroCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Create particles
    const COUNT = window.innerWidth < 768 ? 18 : 38;
    for (let i = 0; i < COUNT; i++) particles.push(new Particle());

    loop();
  }

  return { init };
})();


/* ============================================================
   4. MOUSE PARALLAX — Hero (depth layers)
   Water bg + ink SVGs + content react to mouse position
============================================================ */
const MouseParallax = (() => {
  const hero    = document.querySelector('.hero-section');
  const waterBg = document.querySelector('.hero-water-bg');
  const inkTL   = document.querySelector('.ink-svg-tl');
  const inkBR   = document.querySelector('.ink-svg-br');
  const orbA    = document.querySelector('.hero-orb-a');
  const orbB    = document.querySelector('.hero-orb-b');

  let targetX = 0, targetY = 0;
  let currentX = 0, currentY = 0;
  let rafId;

  function lerp(start, end, factor) {
    return start + (end - start) * factor;
  }

  function onMove(e) {
    if (!hero) return;
    const { width, height, left, top } = hero.getBoundingClientRect();
    targetX = ((e.clientX - left) / width  - 0.5) * 2;
    targetY = ((e.clientY - top)  / height - 0.5) * 2;
  }

  function onLeave() {
    targetX = 0;
    targetY = 0;
  }

  function animate() {
    // Smooth interpolation (lerp) for buttery feel
    currentX = lerp(currentX, targetX, 0.06);
    currentY = lerp(currentY, targetY, 0.06);

    const cx = currentX, cy = currentY;

    // Water bg moves least (background depth)
    if (waterBg) {
      waterBg.style.transform =
        `translate3d(${cx * 18}px, ${cy * 12}px, 0)`;
    }
    // Ink SVGs move more (foreground depth)
    if (inkTL) inkTL.style.transform = `translate(${cx * -28}px, ${cy * -20}px)`;
    if (inkBR) inkBR.style.transform = `translate(${cx * 24}px,  ${cy * 18}px)`;

    // Orbs drift with parallax
    if (orbA) orbA.style.transform = `translate(${cx * -20}px, ${cy * -15}px)`;
    if (orbB) orbB.style.transform = `translate(${cx * 15}px,  ${cy * 12}px)`;

    rafId = requestAnimationFrame(animate);
  }

  function init() {
    if (!hero) return;
    hero.addEventListener('mousemove', onMove, { passive: true });
    hero.addEventListener('mouseleave', onLeave, { passive: true });
    animate();
  }

  return { init };
})();


/* ============================================================
   5. SCROLL PARALLAX — Hero content fades & shifts on scroll
   Applies to the hero content block (not the bg — mouse parallax
   already owns that). Creates a natural depth effect as user scrolls.
============================================================ */
const ScrollParallax = (() => {
  const heroContent = document.querySelector('.hero-section > .relative');
  const heroSection = document.querySelector('.hero-section');
  let ticking = false;

  function update() {
    const y = window.scrollY;
    if (!heroSection) return;
    const heroH = heroSection.offsetHeight;

    if (y < heroH && heroContent) {
      const progress = y / heroH;
      // Content drifts up slowly and fades — Big Tech parallax feel
      const translateY = progress * 60;
      const opacity    = 1 - progress * 1.4;
      heroContent.style.transform = `translateY(${translateY}px)`;
      heroContent.style.opacity   = Math.max(opacity, 0);
    }
    ticking = false;
  }

  function onScroll() {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }

  function init() {
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  return { init };
})();


/* ============================================================
   6. SCROLL REVEAL — IntersectionObserver
   Elementos con .reveal-up aparecen al entrar al viewport
============================================================ */
const ScrollReveal = (() => {
  let obs;

  function init() {
    obs = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => {
            entry.target.classList.add('revealed');
          }, i * 65);
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold:   0.1,
      rootMargin: '0px 0px -50px 0px',
    });

    document.querySelectorAll('.reveal-up').forEach(el => obs.observe(el));
  }

  return { init };
})();


/* ============================================================
   7. STAGGER GRIDS — Productos, Beneficios, Proceso
   Más impacto visual que reveal-up individual
============================================================ */
const StaggerGrids = (() => {

  function setupGrid(gridSelector, itemSelector, threshold = 0.08) {
    const grid = document.querySelector(gridSelector);
    if (!grid) return;

    // Pre-hide items
    const items = grid.querySelectorAll(itemSelector);
    items.forEach(item => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(32px) scale(0.97)';
      item.style.transition = 'opacity 0.6s cubic-bezier(0.16,1,0.3,1), transform 0.6s cubic-bezier(0.16,1,0.3,1)';
    });

    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      items.forEach((item, i) => {
        setTimeout(() => {
          item.style.opacity = '1';
          item.style.transform = 'translateY(0) scale(1)';
        }, 80 + i * 65);
      });
      obs.disconnect();
    }, { threshold });

    obs.observe(grid);
  }

  function init() {
    setupGrid('#productos .grid',  '.prod-card');
    setupGrid('#beneficios .grid', '.ben-card');
    setupGrid('#proceso .grid',    '.proc-card', 0.05);
  }

  return { init };
})();


/* ============================================================
   8. COUNTER ANIMATION — Números en las stat cards
   Vanilla counter con easing
============================================================ */
const Counters = (() => {

  function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function animateCount(el, target, duration, suffix = '', prefix = '') {
    const start = performance.now();

    function tick(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const value = Math.round(easeOutExpo(progress) * target);
      el.textContent = prefix + value.toLocaleString('es-MX') + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  function init() {
    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;

      const el1 = document.querySelector('#fc-1 .f-stat-n');
      const el2 = document.querySelector('#fc-2 .f-stat-n');

      if (el1) {
        setTimeout(() => animateCount(el1, 1000, 1800, '+', ''), 700);
      }
      if (el2) {
        // Static label (no counter needed — is "24 – 48 hs")
      }
      obs.disconnect();
    }, { threshold: 0.4 });

    const hero = document.querySelector('#inicio');
    if (hero) obs.observe(hero);
  }

  return { init };
})();


/* ============================================================
   9. 3D CARD TILT — producto cards reaccionan al mouse
   Perspectiva 3D nativa con transform
============================================================ */
const CardTilt = (() => {

  function addTilt(card) {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width  - 0.5;
      const y = (e.clientY - rect.top)  / rect.height - 0.5;
      const rotY = x * 10;
      const rotX = y * -8;
      card.style.transform = `
        translateY(-6px) scale(1.01)
        perspective(700px)
        rotateY(${rotY}deg)
        rotateX(${rotX}deg)
      `;
      // Dynamic glow spot
      card.style.setProperty('--gx', (x + 0.5) * 100 + '%');
      card.style.setProperty('--gy', (y + 0.5) * 100 + '%');
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  }

  function init() {
    // Apply after grid stagger settles
    setTimeout(() => {
      document.querySelectorAll('.prod-card').forEach(addTilt);
    }, 1000);
  }

  return { init };
})();


/* ============================================================
   10. NAVBAR
============================================================ */
const Navbar = (() => {
  const nav  = document.getElementById('navbar');
  const btn  = document.getElementById('menu-btn');
  const menu = document.getElementById('mobile-menu');

  function onScroll() {
    if (!nav) return;
    nav.classList.toggle('scrolled', window.scrollY > 30);
  }

  function toggleMenu() {
    if (!menu) return;
    menu.classList.toggle('hidden');
  }

  function init() {
    window.addEventListener('scroll', onScroll, { passive: true });
    if (btn) btn.addEventListener('click', toggleMenu);

    document.querySelectorAll('.mobile-link').forEach(l => {
      l.addEventListener('click', () => menu?.classList.add('hidden'));
    });

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const target = document.querySelector(a.getAttribute('href'));
        if (!target) return;
        e.preventDefault();
        window.scrollTo({
          top: target.getBoundingClientRect().top + window.scrollY - 80,
          behavior: 'smooth',
        });
      });
    });
  }

  return { init };
})();


/* ============================================================
   11. CONTACT FORM → WHATSAPP
============================================================ */
const ContactForm = (() => {
  function init() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre   = form.querySelector('[name="nombre"]')?.value.trim();
      const empresa  = form.querySelector('[name="empresa"]')?.value.trim();
      const telefono = form.querySelector('[name="telefono"]')?.value.trim();
      const email    = form.querySelector('[name="email"]')?.value.trim();
      const mensaje  = form.querySelector('[name="mensaje"]')?.value.trim();

      if (!nombre || !telefono || !mensaje) {
        // Visual shake on missing fields
        form.style.animation = 'none';
        form.offsetHeight; // reflow
        form.style.animation = 'formShake 0.4s ease';
        alert('Por favor completa los campos obligatorios (*)');
        return;
      }

      const txt =
        `¡Hola! Contacto desde la web de Impresos MarqueS 👋\n\n` +
        `*Nombre:* ${nombre}\n` +
        (empresa  ? `*Empresa:* ${empresa}\n`  : '') +
        `*Teléfono:* ${telefono}\n` +
        (email    ? `*Email:* ${email}\n`    : '') +
        `\n*Necesito cotizar:*\n${mensaje}`;

      window.open(
        `https://wa.me/5215587049962?text=${encodeURIComponent(txt)}`,
        '_blank'
      );
    });
  }

  return { init };
})();


/* ============================================================
   12. GLOW EFFECT — CTA button glow follows mouse
============================================================ */
const ButtonGlow = (() => {
  function init() {
    document.querySelectorAll('.hero-btn-primary').forEach(btn => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        btn.style.setProperty('--mx', x + 'px');
        btn.style.setProperty('--my', y + 'px');
      });
    });
  }
  return { init };
})();


/* ============================================================
   13. SCROLL PROGRESS BAR
   Barra delgada en top del viewport que avanza con el scroll
============================================================ */
const ScrollProgress = (() => {
  const bar = document.getElementById('scroll-progress');

  function update() {
    if (!bar) return;
    const scrolled = window.scrollY;
    const total    = document.documentElement.scrollHeight - window.innerHeight;
    const pct      = total > 0 ? (scrolled / total) * 100 : 0;
    bar.style.width = pct + '%';
  }

  function init() {
    window.addEventListener('scroll', update, { passive: true });
  }

  return { init };
})();


/* ============================================================
   14. BACK TO TOP BUTTON
   Aparece después de 300px de scroll
============================================================ */
const BackToTop = (() => {
  const btn = document.getElementById('back-top');

  function toggle() {
    if (!btn) return;
    btn.classList.toggle('visible', window.scrollY > 300);
  }

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function init() {
    if (!btn) return;
    window.addEventListener('scroll', toggle, { passive: true });
    btn.addEventListener('click', scrollTop);
  }

  return { init };
})();


/* ============================================================
   15. ACTIVE NAV LINK — resalta el link de la sección visible
============================================================ */
const ActiveNav = (() => {
  const sections = ['inicio', 'productos', 'beneficios', 'proceso', 'contacto'];
  const links    = document.querySelectorAll('.nav-link');

  function update() {
    let current = '';
    sections.forEach(id => {
      const sec = document.getElementById(id);
      if (!sec) return;
      if (window.scrollY >= sec.offsetTop - 140) current = id;
    });

    links.forEach(link => {
      const href = link.getAttribute('href')?.replace('#', '');
      link.classList.toggle('active', href === current);
    });
  }

  function init() {
    window.addEventListener('scroll', update, { passive: true });
  }

  return { init };
})();


/* ============================================================
   16. HERO TYPING EFFECT
   Subtítulo aparece letra a letra después del hero entrance
============================================================ */
const HeroTyping = (() => {

  function typeText(el, text, speed = 22, delay = 0) {
    el.textContent = '';
    let i = 0;

    // Add blinking cursor
    const cursor = document.createElement('span');
    cursor.className = 'typing-cursor';
    el.appendChild(cursor);

    setTimeout(() => {
      const interval = setInterval(() => {
        if (i < text.length) {
          el.insertBefore(document.createTextNode(text[i]), cursor);
          i++;
        } else {
          clearInterval(interval);
          // Remove cursor after a moment
          setTimeout(() => {
            if (cursor.parentNode) cursor.remove();
          }, 2000);
        }
      }, speed);
    }, delay);
  }

  function init() {
    // Desktop only — typing effect on subtitle
    if (window.innerWidth < 768) return;

    const sub = document.getElementById('h-sub');
    if (!sub) return;

    // Store original text before hero entrance hides it
    const originalText = sub.dataset.text || sub.textContent.trim();
    sub.dataset.text = originalText;

    // After loader exits + hero entrance sequence (~2.2s total)
    setTimeout(() => {
      // Only if the element is already visible (animate-in applied)
      if (!sub.classList.contains('animate-in')) return;
      typeText(sub, originalText, 16, 0);
    }, 2400);
  }

  return { init };
})();


/* ============================================================
   17. ORBS MOUSE GLOW — orbs in CTA section follow mouse
============================================================ */
const OrbsMouseGlow = (() => {
  function init() {
    const ctaSection = document.querySelector('.cta-banner');
    if (!ctaSection) return;

    const orbA = ctaSection.querySelector('.cta-orb-a');
    const orbB = ctaSection.querySelector('.cta-orb-b');
    if (!orbA && !orbB) return;

    ctaSection.addEventListener('mousemove', (e) => {
      const { width, height, left, top } = ctaSection.getBoundingClientRect();
      const x = (e.clientX - left) / width;
      const y = (e.clientY - top)  / height;

      if (orbA) {
        orbA.style.transform = `translate(${(x - 0.5) * -40}px, ${(y - 0.5) * -30}px)`;
      }
      if (orbB) {
        orbB.style.transform = `translate(${(x - 0.5) * 30}px, ${(y - 0.5) * 25}px)`;
      }
    }, { passive: true });

    ctaSection.addEventListener('mouseleave', () => {
      if (orbA) orbA.style.transform = '';
      if (orbB) orbB.style.transform = '';
    });
  }

  return { init };
})();


/* ============================================================
   18. HERO CANVAS — Ink splash on click
   Click en el hero genera una explosión de partículas
============================================================ */
const ClickSplash = (() => {
  const COLORS = ['#F5C500', '#D42B2B', '#00AEEF', '#ffffff'];

  function createSplash(x, y, canvas) {
    const ctx = canvas.getContext('2d');
    const particles = [];
    const COUNT = 18;

    for (let i = 0; i < COUNT; i++) {
      const angle = (Math.PI * 2 * i) / COUNT + (Math.random() - 0.5) * 0.8;
      const speed = Math.random() * 5 + 2;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: Math.random() * 5 + 2,
        alpha: 1,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    }

    function animate() {
      particles.forEach(p => {
        p.x  += p.vx;
        p.y  += p.vy;
        p.vy += 0.15; // gravity
        p.alpha -= 0.04;

        if (p.alpha <= 0) return;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle   = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      const alive = particles.some(p => p.alpha > 0);
      if (alive) requestAnimationFrame(animate);
    }

    animate();
  }

  function init() {
    const canvas = document.getElementById('heroCanvas');
    const hero   = document.querySelector('.hero-section');
    if (!canvas || !hero) return;

    hero.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      createSplash(
        e.clientX - rect.left,
        e.clientY - rect.top,
        canvas
      );
    });
  }

  return { init };
})();


/* ============================================================
   19. ELEMENT ENTRANCE — animates elements outside reveal-up
   (trust items, process numbers, etc.)
============================================================ */
const ExtraReveal = (() => {

  function animateOnView(selector, staggerMs = 80) {
    const items = document.querySelectorAll(selector);
    if (!items.length) return;

    items.forEach(el => {
      el.style.opacity   = '0';
      el.style.transform = 'translateY(20px)';
      el.style.transition = 'opacity 0.55s cubic-bezier(0.16,1,0.3,1), transform 0.55s cubic-bezier(0.16,1,0.3,1)';
    });

    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      items.forEach((el, i) => {
        setTimeout(() => {
          el.style.opacity   = '1';
          el.style.transform = 'translateY(0)';
        }, i * staggerMs);
      });
      obs.disconnect();
    }, { threshold: 0.12 });

    // Observe parent of first item
    if (items[0].parentElement) obs.observe(items[0].parentElement);
  }

  function init() {
    animateOnView('.c-row',     100);
    animateOnView('.sp-step',    90);
    animateOnView('.info-row',  110);
  }

  return { init };
})();


/* ============================================================
   20. HERO GRADIENT ANIMATION — dynamic background shift
   Shifts the overlay gradient on scroll for depth effect
============================================================ */
const HeroGradientShift = (() => {
  const overlay = document.querySelector('.hero-overlay');
  let ticking = false;

  function update() {
    if (!overlay) return;
    const progress = Math.min(window.scrollY / (window.innerHeight * 0.8), 1);
    const opacity  = 0.7 + progress * 0.25;
    overlay.style.opacity = opacity;
    ticking = false;
  }

  function init() {
    window.addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
  }

  return { init };
})();


/* ============================================================
   21. TEXT SCRAMBLE — letras aleatorias resuelven al texto real
   Efecto Big Tech clásico: hackeo → legibilidad (Google, Linear, Vercel)
============================================================ */
const TextScramble = (() => {
  const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#%*?';

  function scramble(el, duration) {
    const original = el.textContent;
    if (!original.trim() || original.length <= 1) return;
    const start = performance.now();

    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      const resolved = Math.floor(progress * original.length);
      let out = '';
      for (let i = 0; i < original.length; i++) {
        if (i < resolved || original[i] === ' ' || original[i] === ',') {
          out += original[i];
        } else {
          out += CHARS[Math.floor(Math.random() * CHARS.length)];
        }
      }
      el.textContent = out;
      if (progress < 1) requestAnimationFrame(frame);
      else el.textContent = original;
    }

    requestAnimationFrame(frame);
  }

  function run() {
    const words = document.querySelectorAll('#h-title .word');
    words.forEach((word, i) => {
      // Skip accent span (background-clip:text would show garbled gradient on random chars)
      if (word.classList.contains('hero-title-accent')) return;
      setTimeout(() => scramble(word, 380), 320 + i * 80);
    });
  }

  return { run };
})();


/* ============================================================
   22. MAGNETIC BUTTONS — botones se atraen suavemente al cursor
   Efecto premium con lerp interpolation (Apple, Stripe, Linear)
============================================================ */
const MagneticButtons = (() => {

  function addMagnetic(el, strength) {
    let tx = 0, ty = 0, cx = 0, cy = 0, raf;

    function lerp(a, b, t) { return a + (b - a) * t; }

    function tick() {
      cx = lerp(cx, tx, 0.13);
      cy = lerp(cy, ty, 0.13);
      el.style.setProperty('--mag-x', cx.toFixed(2) + 'px');
      el.style.setProperty('--mag-y', cy.toFixed(2) + 'px');
      el.style.transform = `translate(var(--mag-x,0px), var(--mag-y,0px))`;

      if (Math.abs(cx - tx) > 0.05 || Math.abs(cy - ty) > 0.05) {
        raf = requestAnimationFrame(tick);
      } else if (tx === 0 && ty === 0) {
        el.style.transform = '';
        el.style.removeProperty('--mag-x');
        el.style.removeProperty('--mag-y');
      }
    }

    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      tx = (e.clientX - (r.left + r.width  / 2)) * strength;
      ty = (e.clientY - (r.top  + r.height / 2)) * strength;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    });

    el.addEventListener('mouseleave', () => {
      tx = 0; ty = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    });
  }

  function init() {
    if (window.innerWidth < 1024) return; // desktop only

    // Lighter strength on hero CTAs, stronger on nav
    document.querySelectorAll('.hero-btn-primary').forEach(el => addMagnetic(el, 0.22));
    document.querySelectorAll('.hero-btn-secondary').forEach(el => addMagnetic(el, 0.2));
    document.querySelectorAll('.nav-cta').forEach(el => addMagnetic(el, 0.32));
  }

  return { init };
})();


/* ============================================================
   23. TITLE SCAN LINE — destello de luz cruza el título
   Microinteracción periódica que da vida a la sección sin molestar
============================================================ */
const TitleScanLine = (() => {

  function doScan() {
    const title = document.getElementById('h-title');
    if (!title) return;
    title.classList.remove('title-scanning');
    void title.offsetWidth; // force reflow to restart animation
    title.classList.add('title-scanning');

    // Remove class after animation ends so it can be triggered again
    setTimeout(() => title.classList.remove('title-scanning'), 1400);
  }

  function init() {
    // First scan starts after the hero entrance sequence completes
    setTimeout(() => {
      doScan();
      setInterval(doScan, 8000);
    }, 2800);
  }

  return { init };
})();


/* ============================================================
   BOOT — initialize all modules
============================================================ */
document.addEventListener('DOMContentLoaded', () => {

  // UI / Navigation
  Navbar.init();
  ContactForm.init();
  ScrollProgress.init();
  BackToTop.init();
  ActiveNav.init();

  // Scroll animations
  ScrollReveal.init();
  StaggerGrids.init();
  ExtraReveal.init();

  // Interactive effects
  CardTilt.init();
  ButtonGlow.init();
  OrbsMouseGlow.init();
  HeroGradientShift.init();
  MagneticButtons.init();
  TitleScanLine.init();

  // Hero — Canvas, parallax, mouse
  ParticleSystem.init();
  MouseParallax.init();
  ScrollParallax.init();
  ClickSplash.init();
  Counters.init();

  // Typing effect (desktop only, delayed)
  HeroTyping.init();

  // LOADER — must be last: controls page visibility + triggers HeroAnimations
  Loader.init();
});
