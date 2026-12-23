// Light/Dark theme slider with localStorage persistence
(function () {
  const sliderButtons = document.querySelectorAll('.slider-button');
  const sliderTrack = document.querySelector('.slider-track');
  const sliderThumb = document.querySelector('.slider-thumb');
  const themeControls = document.querySelector('.theme-controls');

  function applyTheme(theme) {
    const resolved = theme === 'dark' ? 'dark' : 'light';
    document.body.classList.remove('theme-light', 'theme-dark');
    document.body.classList.add(`theme-${resolved}`);

    sliderButtons.forEach((btn) => {
      const isActive = btn.dataset.theme === resolved;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-checked', String(isActive));
    });

    if (sliderThumb) {
      sliderThumb.style.left = '';
      sliderThumb.classList.toggle('dark', resolved === 'dark');
    }
  }

  function setTheme(theme) {
    applyTheme(theme);
    try {
      localStorage.setItem('colorTheme', theme);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }

  let initialTheme = 'light';
  try {
    initialTheme = localStorage.getItem('colorTheme') || 'light';
  } catch {
    initialTheme = 'light';
  }
  applyTheme(initialTheme);

  // Slider button clicks
  sliderButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setTheme(button.dataset.theme);
    });
  });

  // Slider track click
  if (sliderTrack) {
    sliderTrack.addEventListener('click', (e) => {
      const rect = sliderTrack.getBoundingClientRect();
      setTheme(e.clientX - rect.left < rect.width / 2 ? 'light' : 'dark');
    });
  }

  // Drag support (mouse & touch)
  if (sliderThumb && sliderTrack) {
    let isDragging = false;

    const getClientX = (e) =>
      e.touches ? e.touches[0].clientX : e.changedTouches ? e.changedTouches[0].clientX : e.clientX;

    const onStart = (e) => {
      isDragging = true;
      sliderThumb.classList.add('dragging');
      e.preventDefault();
    };

    const onMove = (e) => {
      if (!isDragging) return;
      const rect = sliderTrack.getBoundingClientRect();
      const thumbW = sliderThumb.offsetWidth;
      const clampedX = Math.max(2, Math.min(getClientX(e) - rect.left - thumbW / 2, rect.width - thumbW - 2));
      sliderThumb.style.left = `${clampedX}px`;
    };

    const onEnd = (e) => {
      if (!isDragging) return;
      isDragging = false;
      sliderThumb.classList.remove('dragging');
      const rect = sliderTrack.getBoundingClientRect();
      setTheme(getClientX(e) - rect.left < rect.width / 2 ? 'light' : 'dark');
    };

    sliderThumb.addEventListener('mousedown', onStart);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);

    sliderThumb.addEventListener('touchstart', onStart, { passive: false });
    document.addEventListener('touchmove', onMove, { passive: true });
    document.addEventListener('touchend', onEnd);
  }

  // Fade theme controls while scrolled
  if (themeControls) {
    let ticking = false;

    themeControls.addEventListener('mouseenter', () => {
      themeControls.style.opacity = '1';
    });

    themeControls.addEventListener('mouseleave', () => {
      if (window.scrollY > 100) themeControls.style.opacity = '0.3';
    });

    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          themeControls.style.opacity = window.scrollY > 100 ? '0.3' : '1';
          ticking = false;
        });
      },
      { passive: true }
    );
  }
})();
