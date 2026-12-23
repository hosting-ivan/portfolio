// Shared media behaviors: reliable viewport-based video playback & optional slideshows
(function () {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function safePlay(video) {
    if (reducedMotion) return;
    video.muted = true;
    video.playsInline = true;

    const attempt = () => {
      const p = video.play();
      if (p && p.catch) {
        p.catch(() => {
          // Retry once the video has buffered enough data
          if (video.readyState < 2) {
            video.addEventListener('canplay', () => {
              if (video.dataset.inView === '1') {
                const retry = video.play();
                if (retry && retry.catch) retry.catch(() => {});
              }
            }, { once: true });
          }
        });
      }
    };

    if (video.preload === 'none' && video.readyState === 0) {
      video.preload = 'auto';
      video.load();
    }
    attempt();
  }

  // Play looping muted videos reliably whenever they are in or near the viewport
  const videos = document.querySelectorAll('video[data-auto], video[autoplay]');
  if (videos.length) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const video = entry.target;
            if (entry.isIntersecting) {
              video.dataset.inView = '1';
              safePlay(video);
            } else {
              video.dataset.inView = '0';
              if (!video.paused) video.pause();
            }
          });
        },
        { rootMargin: '120px 0px', threshold: 0.05 }
      );

      videos.forEach((video) => observer.observe(video));
    } else {
      videos.forEach((video) => {
        video.dataset.inView = '1';
        safePlay(video);
      });
    }

    // Resume visible videos if the tab returns from background or after strict autoplay unlock
    const resumeVisible = () => {
      videos.forEach((video) => {
        if (video.dataset.inView === '1' && video.paused) {
          safePlay(video);
        }
      });
    };

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) resumeVisible();
    });
    window.addEventListener('pointerdown', resumeVisible, { once: true, passive: true });
  }

  // Optional dot-controlled slideshows (e.g. Form Energy)
  document.querySelectorAll('.slideshow').forEach((slideshow) => {
    const slides = slideshow.querySelectorAll('.slide');
    const dots = slideshow.querySelectorAll('.dot');
    if (!slides.length) return;

    let current = 0;
    let timer = null;

    function goTo(index) {
      slides[current].classList.remove('active');
      if (dots[current]) dots[current].classList.remove('active');
      current = index;
      slides[current].classList.add('active');
      if (dots[current]) dots[current].classList.add('active');
    }

    function startTimer() {
      if (reducedMotion) return;
      timer = setInterval(() => goTo((current + 1) % slides.length), 3500);
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        clearInterval(timer);
        goTo(Number(dot.dataset.index));
        startTimer();
      });
    });

    slides[0].classList.add('active');
    startTimer();
  });
})();
