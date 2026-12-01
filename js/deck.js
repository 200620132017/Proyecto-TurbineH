document.addEventListener('DOMContentLoaded', () => {
  const deck = document.getElementById('deck');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const dotsWrap = document.getElementById('dots');
  const counter = document.getElementById('counter');
  let current = 0;

  // Generar puntos inferiores
  if (dotsWrap && slides.length) {
    dotsWrap.innerHTML = '';
    slides.forEach((_, idx) => {
      const b = document.createElement('button');
      b.className = 'dot' + (idx === 0 ? ' active' : '');
      b.type = 'button';
      b.setAttribute('aria-label', 'Ir a diapositiva ' + (idx + 1));
      b.addEventListener('click', () => window.goSlide(idx));
      dotsWrap.appendChild(b);
    });
  }

  const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll('.dot')) : [];

  function updateUI(index) {
    current = index;
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
    if (counter) {
      counter.textContent =
        String(index + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    }
  }

  window.goSlide = function (index) {
    const target = Math.max(0, Math.min(slides.length - 1, index));
    if (slides[target]) {
      slides[target].scrollIntoView({ behavior: 'smooth' });
      updateUI(target);
    }
  };

  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  if (prevBtn) prevBtn.addEventListener('click', () => window.goSlide(current - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => window.goSlide(current + 1));

  // Cambio de pestañas internas (funciona tanto por onclick como por delegación)
  window.switchTab = function (group, index) {
    document.querySelectorAll(`.sub-tab[data-group="${group}"]`).forEach((btn, i) => {
      btn.classList.toggle('active', i === index);
    });
    document.querySelectorAll(`.tab-pane[data-group="${group}"]`).forEach((pane, i) => {
      pane.classList.toggle('active', i === index);
    });
  };

  document.addEventListener('click', (e) => {
    const tab = e.target.closest('.sub-tab[data-group]');
    if (!tab) return;
    const group = tab.getAttribute('data-group');
    const siblings = Array.from(document.querySelectorAll(`.sub-tab[data-group="${group}"]`));
    const idx = siblings.indexOf(tab);
    if (idx !== -1) window.switchTab(group, idx);
  });

  // Visor ampliado (Lightbox)
  window.openZoom = function (src, caption) {
    const lb = document.getElementById('lightbox');
    const img = document.getElementById('lightboxImg');
    const cap = document.getElementById('lightboxCap');
    if (!lb || !img) return;
    img.src = src;
    if (cap) cap.textContent = caption + '  (Clic o Esc para cerrar)';
    lb.classList.add('open');
  };

  window.closeZoom = function () {
    const lb = document.getElementById('lightbox');
    if (lb) lb.classList.remove('open');
  };

  // Navegación por teclado
  document.addEventListener('keydown', (e) => {
    const lb = document.getElementById('lightbox');
    if (e.key === 'Escape' && lb && lb.classList.contains('open')) {
      window.closeZoom();
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault();
      window.goSlide(current + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      window.goSlide(current - 1);
    }
  });

  // Sincronizar indicador al hacer scroll
  if (deck && slides.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = slides.indexOf(entry.target);
            if (idx !== -1) updateUI(idx);
          }
        });
      },
      { root: deck, threshold: 0.6 }
    );
    slides.forEach((s) => observer.observe(s));
  }
});