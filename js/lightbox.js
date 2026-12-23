// Lightbox viewer for case study images and videos
document.addEventListener('DOMContentLoaded', () => {
  const images = document.querySelectorAll('.image2');
  const videos = document.querySelectorAll('.video2');
  if (!images.length && !videos.length) return;

  if (!document.getElementById('lightbox')) {
    document.body.insertAdjacentHTML(
      'beforeend',
      `
      <div class="lightbox-overlay" id="lightbox" role="dialog" aria-modal="true" aria-label="Media viewer">
        <button type="button" class="lightbox-close" id="lightbox-close" aria-label="Close media viewer">&times;</button>
        <img class="lightbox-content" id="lightbox-img" src="" alt="">
        <video class="lightbox-content" id="lightbox-video" style="display: none;" autoplay loop muted playsinline controls aria-label="Video player"></video>
      </div>
      `
    );
  }

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxVideo = document.getElementById('lightbox-video');
  const lightboxClose = document.getElementById('lightbox-close');
  let lastFocusedElement = null;

  function openLightbox() {
    lastFocusedElement = document.activeElement;
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
    setTimeout(() => lightboxClose.focus(), 100);
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    lightboxVideo.pause();
    lightboxVideo.removeAttribute('src');
    lightboxImg.removeAttribute('src');
    document.body.style.overflow = '';

    if (lastFocusedElement) {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  function bindTrigger(el, handler) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.addEventListener('click', handler);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler(e);
      }
    });
  }

  images.forEach((img) => {
    img.setAttribute('aria-label', `Open image in lightbox: ${img.alt || 'Portfolio image'}`);
    bindTrigger(img, (e) => {
      e.preventDefault();
      e.stopPropagation();
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt || 'Portfolio image';
      lightboxImg.style.display = 'block';
      lightboxVideo.style.display = 'none';
      openLightbox();
    });
  });

  videos.forEach((video) => {
    video.setAttribute('aria-label', video.getAttribute('aria-label') || 'Open video in lightbox');
    bindTrigger(video, (e) => {
      e.preventDefault();
      e.stopPropagation();
      const source = video.querySelector('source');
      const videoSrc = (source && (source.src || source.getAttribute('src'))) || video.currentSrc || video.src;
      if (!videoSrc) return;

      lightboxVideo.src = videoSrc;
      lightboxVideo.load();
      lightboxVideo.style.display = 'block';
      lightboxImg.style.display = 'none';
      openLightbox();
      lightboxVideo.play().catch(() => {});
    });
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox.classList.contains('active')) {
      closeLightbox();
    }
  });
});
