const navLinks = [...document.querySelectorAll('.nav-link')];
const sections = [...document.querySelectorAll('main section[id]')];
const menu = document.querySelector('.menu-toggle');

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.querySelectorAll('.reveal').forEach((item) => item.classList.add('visible'));
  });
}, { threshold: 0.18, rootMargin: '-10% 0px -15% 0px' });

const navObserver = new IntersectionObserver((entries) => {
  const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
  if (!visible) return;
  const id = `#${visible.target.id}`;
  navLinks.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === id));
}, { threshold: 0, rootMargin: '-48% 0px -48% 0px' });

sections.forEach((section) => {
  revealObserver.observe(section);
  navObserver.observe(section);
});

// Page-wide media entrance motion, excluding the homepage, typography marquee and GIF loop.
const mediaRevealItems = [...document.querySelectorAll('main img:not(.ai-image-lightbox-image):not(.legacy-image-lightbox-image):not(.gif-lightbox-image), main video')]
  .filter((item) => !item.closest('#home, .ai-fonts-section, .gif-lab'));
mediaRevealItems.forEach((item, index) => {
  item.classList.add('media-reveal');
  item.style.setProperty('--media-reveal-delay', `${Math.min(index % 6, 5) * 55}ms`);
});
const mediaRevealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('media-revealed');
    observer.unobserve(entry.target);
  });
}, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });
mediaRevealItems.forEach((item) => mediaRevealObserver.observe(item));

// Typography and GIF marquees intentionally stay outside this observer so their loop remains seamless.

menu?.addEventListener('click', () => {
  const open = document.body.classList.toggle('nav-open');
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => {
    document.body.classList.remove('nav-open');
    menu?.setAttribute('aria-expanded', 'false');
    menu?.setAttribute('aria-label', '打开导航');
  });
});

const marquee = document.querySelector('[data-marquee]');
const gifTrack = marquee?.querySelector('[data-gif-track]');
const gifProgress = marquee?.querySelector('.gif-progress span');
const gifProgressBar = marquee?.querySelector('.gif-progress');
let gifsLoaded = false;
const loadGifImage = (image) => {
  if (!image || image.dataset.loaded === 'true') return;
  const source = image.dataset.gifSrc || image.getAttribute('data-gif-src');
  if (!source) return;
  image.setAttribute('src', source);
  image.dataset.loaded = 'true';
};
const loadAllGifs = () => {
  if (!gifTrack || gifsLoaded) return;
  gifTrack.querySelectorAll('img[data-gif-src]').forEach(loadGifImage);
  gifsLoaded = true;
};

if (gifTrack) {
  [...gifTrack.children].forEach((node) => {
    const clone = node.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.removeAttribute('data-gif-card');
    gifTrack.appendChild(clone);
  });
  const setGifDuration = () => {
    const originalWidth = gifTrack.scrollWidth / 2;
    const speed = 90;
    const duration = Math.max(14, originalWidth / speed);
    gifTrack.style.setProperty('--gif-duration', `${duration.toFixed(1)}s`);
  };
  setGifDuration();
  window.addEventListener('resize', setGifDuration);
  window.addEventListener('load', setGifDuration);

  // 横向自动滚动会改变卡片的 transform，逐张观察容易漏触发；
  // 改为 GIF 区域首次进入页面后，统一加载原卡片和循环副本。
  const loadGifSectionWhenVisible = () => {
    const rect = marquee.getBoundingClientRect();
    if (rect.top <= window.innerHeight + 280 && rect.bottom >= -280) {
      loadAllGifs();
      window.removeEventListener('scroll', loadGifSectionWhenVisible);
      window.removeEventListener('resize', loadGifSectionWhenVisible);
    }
  };
  loadAllGifs();
  loadGifSectionWhenVisible();
  window.addEventListener('load', loadGifSectionWhenVisible);
  window.addEventListener('scroll', loadGifSectionWhenVisible, { passive: true });
  window.addEventListener('resize', loadGifSectionWhenVisible);
  window.setTimeout(loadGifSectionWhenVisible, 300);
  window.setTimeout(loadGifSectionWhenVisible, 1000);
}

// Typography marquee — clone original cards for seamless infinite loop
const typoMarquee = document.querySelector('[data-typo-marquee]');
const typoTrack = typoMarquee?.querySelector('[data-typo-track]');
if (typoTrack) {
  [...typoTrack.children].forEach((node) => {
    const clone = node.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    typoTrack.appendChild(clone);
  });
  const setTypoDuration = () => {
    const originalWidth = typoTrack.scrollWidth / 2;
    const speed = 90;
    const duration = Math.max(12, originalWidth / speed);
    typoTrack.style.setProperty('--typo-duration', `${duration.toFixed(1)}s`);
  };
  setTypoDuration();
  window.addEventListener('resize', setTypoDuration);
  window.addEventListener('load', setTypoDuration);
}
const gifPrev = marquee?.querySelector('.gif-prev');
const gifNext = marquee?.querySelector('.gif-next');
const gifLightbox = document.querySelector('.gif-lightbox');
const gifLightboxImage = document.querySelector('.gif-lightbox-image');
const gifLightboxCaption = document.querySelector('.gif-lightbox-caption');
const gifLightboxClose = document.querySelector('.gif-lightbox-close');
let pointerStart = null;
let manualOffset = 0;
let autoTimer = null;
let lastGifTrigger = null;

const setGifProgress = (value) => {
  const percent = Math.max(8, Math.min(92, value));
  if (gifProgress) gifProgress.style.width = `${percent}%`;
  if (gifProgressBar) {
    gifProgressBar.setAttribute('aria-valuenow', String(Math.round(percent)));
  }
};

const updateGifOffset = (offset) => {
  if (!gifTrack) return;
  const maxOffset = Math.max(0, gifTrack.scrollWidth - marquee.clientWidth);
  manualOffset = Math.max(-maxOffset, Math.min(0, offset));
  gifTrack.style.transform = `translate3d(${manualOffset}px, 0, 0)`;
  gifTrack.classList.remove('is-auto');
  marquee.classList.add('is-dragging');
  setGifProgress(8 + Math.abs(manualOffset / (maxOffset || 1)) * 84);
  window.clearTimeout(autoTimer);
  autoTimer = window.setTimeout(() => {
    marquee.classList.remove('is-dragging');
    gifTrack.style.transform = '';
    gifTrack.classList.add('is-auto');
    if (gifProgress) gifProgress.style.width = '';
    if (gifProgressBar) gifProgressBar.setAttribute('aria-valuenow', '0');
  }, 1800);
};

marquee?.addEventListener('wheel', (event) => {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  event.preventDefault();
  updateGifOffset(manualOffset - event.deltaY);
}, { passive: false });

document.addEventListener('wheel', (event) => {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  const legacyCase = event.target.closest('.legacy-case');
  if (!legacyCase) return;
  const gallery = legacyCase.querySelector('.legacy-h5-gallery, .legacy-interaction-gallery');
  if (!gallery || gallery.scrollWidth <= gallery.clientWidth) return;
  event.preventDefault();
  gallery.scrollLeft += event.deltaY;
}, { passive: false, capture: true });

marquee?.addEventListener('pointerdown', (event) => {
  if (event.target.closest('.gif-preview-trigger, .gif-control')) return;
  pointerStart = { x: event.clientX, offset: manualOffset };
  marquee.classList.add('is-dragging');
  marquee.setPointerCapture?.(event.pointerId);
});
marquee?.addEventListener('pointermove', (event) => {
  if (!pointerStart) return;
  updateGifOffset(pointerStart.offset + event.clientX - pointerStart.x);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => {
  marquee?.addEventListener(type, () => { pointerStart = null; });
});

gifPrev?.addEventListener('click', () => updateGifOffset(manualOffset + Math.min(300, marquee.clientWidth * .72)));
gifNext?.addEventListener('click', () => updateGifOffset(manualOffset - Math.min(300, marquee.clientWidth * .72)));

document.querySelectorAll('.gif-preview-trigger').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const image = trigger.querySelector('img');
    if (!gifLightbox || !gifLightboxImage || !image) return;
    loadGifImage(image);
    lastGifTrigger = trigger;
    gifLightboxImage.src = image.currentSrc || image.src;
    gifLightboxImage.alt = image.alt;
    gifLightboxCaption.textContent = trigger.closest('figure')?.querySelector('figcaption')?.textContent.trim() || image.alt;
    gifLightbox.classList.add('is-open');
    gifLightbox.setAttribute('aria-hidden', 'false');
    gifLightboxClose?.focus();
  });
});

const closeGifLightbox = () => {
  if (!gifLightbox) return;
  gifLightbox.classList.remove('is-open');
  gifLightbox.setAttribute('aria-hidden', 'true');
  if (gifLightboxImage) gifLightboxImage.removeAttribute('src');
  lastGifTrigger?.focus();
};

gifLightboxClose?.addEventListener('click', closeGifLightbox);
gifLightbox?.addEventListener('click', (event) => {
  if (event.target === gifLightbox) closeGifLightbox();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && gifLightbox?.classList.contains('is-open')) closeGifLightbox();
});

if (gifTrack) {
  requestAnimationFrame(() => gifTrack.classList.add('is-auto'));
}

// Typo marquee interactions: drag + wheel to scroll, auto-resume after idle
let typoPointerStart = null;
let typoManualOffset = 0;
let typoAutoTimer = null;

const updateTypoOffset = (offset) => {
  if (!typoTrack) return;
  const maxOffset = Math.max(0, typoTrack.scrollWidth - typoMarquee.clientWidth);
  typoManualOffset = Math.max(-maxOffset, Math.min(0, offset));
  typoTrack.style.transform = `translate3d(${typoManualOffset}px, 0, 0)`;
  typoTrack.classList.remove('is-auto');
  typoMarquee.classList.add('is-dragging');
  window.clearTimeout(typoAutoTimer);
  typoAutoTimer = window.setTimeout(() => {
    typoMarquee.classList.remove('is-dragging');
    typoTrack.style.transform = '';
    typoTrack.classList.add('is-auto');
  }, 1800);
};

typoMarquee?.addEventListener('wheel', (event) => {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  event.preventDefault();
  updateTypoOffset(typoManualOffset - event.deltaY);
}, { passive: false });

typoMarquee?.addEventListener('pointerdown', (event) => {
  if (event.target.closest('.ai-image-open')) return;
  typoPointerStart = { x: event.clientX, offset: typoManualOffset };
  typoMarquee.classList.add('is-dragging');
  typoMarquee.setPointerCapture?.(event.pointerId);
});
typoMarquee?.addEventListener('pointermove', (event) => {
  if (!typoPointerStart) return;
  updateTypoOffset(typoPointerStart.offset + event.clientX - typoPointerStart.x);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => {
  typoMarquee?.addEventListener(type, () => { typoPointerStart = null; });
});

if (typoTrack) {
  requestAnimationFrame(() => typoTrack.classList.add('is-auto'));
}

// 视频按可视区域加载：保留自动播放，但只让视口附近的视频请求并播放。
const videoPosterBase = 'assets/video-posters/';
const lazyVideos = [...document.querySelectorAll('video')].filter((video) => !video.classList.contains('lightbox-video'));
const getVideoSource = (video) => video.querySelector('source')?.dataset.src || video.querySelector('source')?.getAttribute('src') || '';
const getVideoPoster = (source) => `${videoPosterBase}${source.split('/').pop().replace(/\.mp4$/i, '.jpg')}`;
const loadInlineVideo = (video) => {
  if (!video) return '';
  const source = video.querySelector('source');
  const src = getVideoSource(video);
  if (!source || !src) return '';
  if (!source.getAttribute('src')) {
    source.setAttribute('src', src);
    video.preload = 'auto';
    video.load();
  }
  video.dataset.loaded = 'true';
  return src;
};

const playVisibleVideo = (video) => {
  loadInlineVideo(video);
  const play = () => video.play().catch(() => {});
  if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
    play();
  } else {
    video.addEventListener('canplay', play, { once: true });
  }
};

lazyVideos.forEach((video) => {
  const src = getVideoSource(video);
  if (src) video.poster = getVideoPoster(src);
  video.preload = 'none';
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.addEventListener('play', () => video.closest('.video-open')?.classList.add('is-playing'));
  video.addEventListener('pause', () => video.closest('.video-open')?.classList.remove('is-playing'));
});

const videoObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const video = entry.target;
    if (entry.isIntersecting) {
      playVisibleVideo(video);
    } else {
      video.pause();
    }
  });
}, { rootMargin: '0px', threshold: 0.2 });
lazyVideos.forEach((video) => videoObserver.observe(video));

const lightbox = document.querySelector('.video-lightbox');
const lightboxVideo = document.querySelector('.lightbox-video');
const lightboxCaption = document.querySelector('.lightbox-caption');
const lightboxClose = document.querySelector('.lightbox-close');
let lastVideoTrigger = null;

const closeLightbox = () => {
  if (!lightbox) return;
  lightbox.classList.remove('is-open');
  lightbox.setAttribute('aria-hidden', 'true');
  lightboxVideo?.pause();
  if (lightboxVideo) lightboxVideo.removeAttribute('src');
  lastVideoTrigger?.focus();
};

const openVideoLightbox = (trigger, source, caption) => {
  if (!lightbox || !lightboxVideo || !source) return;
  lastVideoTrigger = trigger;
  lightboxVideo.src = source;
  lightboxVideo.currentTime = 0;
  lightboxCaption.textContent = caption || '';
  lightbox.classList.add('is-open');
  lightbox.setAttribute('aria-hidden', 'false');
  lightboxVideo.play().catch(() => {});
  lightboxClose?.focus();
};

document.querySelectorAll('.video-open').forEach((trigger) => {
  trigger.addEventListener('click', (event) => {
    const inlineVideo = trigger.querySelector('video');
    const source = inlineVideo ? loadInlineVideo(inlineVideo) : trigger.querySelector('source')?.dataset.src || trigger.querySelector('source')?.getAttribute('src');
    const caption = trigger.closest('figure')?.querySelector('figcaption')?.textContent.trim()
      || trigger.closest('.vibe-card')?.querySelector('h3')?.textContent.trim()
      || trigger.getAttribute('aria-label')?.replace(/^放大查看|演示视频$/g, '').trim();
    if (!source) return;

    // 点击“放大 ↗”进入灯箱；点击视频本体仍然保持原地自动播放。
    if (event.target.closest('.video-expand')) {
      event.preventDefault();
      inlineVideo?.pause();
      openVideoLightbox(trigger, source, caption);
      return;
    }

    if (inlineVideo) {
      inlineVideo.controls = true;
      inlineVideo.play().catch(() => {});
      return;
    }

    openVideoLightbox(trigger, source, caption);
  });
});

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && lightbox?.classList.contains('is-open')) closeLightbox();
});

const aiImageLightbox = document.querySelector('.ai-image-lightbox');
const aiImageLightboxImage = document.querySelector('.ai-image-lightbox-image');
const aiImageLightboxCaption = document.querySelector('.ai-image-lightbox-caption');
const aiImageLightboxClose = document.querySelector('.ai-image-lightbox-close');
let lastAiImageTrigger = null;

const closeAiImageLightbox = () => {
  if (!aiImageLightbox) return;
  aiImageLightbox.classList.remove('is-open');
  aiImageLightbox.setAttribute('aria-hidden', 'true');
  aiImageLightboxImage?.removeAttribute('src');
  lastAiImageTrigger?.focus();
};

document.querySelectorAll('.ai-image-open').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const image = trigger.querySelector('img');
    if (!aiImageLightbox || !aiImageLightboxImage || !image) return;
    lastAiImageTrigger = trigger;
    aiImageLightboxImage.src = image.currentSrc || image.src;
    aiImageLightboxImage.alt = image.alt;
    aiImageLightboxCaption.textContent = trigger.closest('figure')?.querySelector('figcaption')?.textContent.trim() || image.alt;
    aiImageLightbox.classList.add('is-open');
    aiImageLightbox.setAttribute('aria-hidden', 'false');
    aiImageLightboxClose?.focus();
  });
});

aiImageLightboxClose?.addEventListener('click', closeAiImageLightbox);
aiImageLightbox?.addEventListener('click', (event) => {
  if (event.target === aiImageLightbox) closeAiImageLightbox();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && aiImageLightbox?.classList.contains('is-open')) closeAiImageLightbox();
});

// Legacy gallery image lightbox: click to enlarge, with prev/next navigation
const legacyLightbox = document.querySelector('.legacy-image-lightbox');
const legacyLightboxImage = document.querySelector('.legacy-image-lightbox-image');
const legacyLightboxCaption = document.querySelector('.legacy-image-lightbox-caption');
const legacyLightboxPrev = document.querySelector('.legacy-image-lightbox-prev');
const legacyLightboxNext = document.querySelector('.legacy-image-lightbox-next');
const legacyLightboxClose = document.querySelector('.legacy-image-lightbox-close');
let legacyGalleryImages = [];
let legacyCurrentIndex = 0;
let lastLegacyTrigger = null;

const showLegacyImage = (index) => {
  if (!legacyGalleryImages.length) return;
  const total = legacyGalleryImages.length;
  legacyCurrentIndex = (index + total) % total;
  const item = legacyGalleryImages[legacyCurrentIndex];
  legacyLightboxImage.src = item.src;
  legacyLightboxImage.alt = item.alt;
  legacyLightboxCaption.textContent = item.caption;
};

const openLegacyLightbox = (gallery, img) => {
  if (!legacyLightbox) return;
  const figures = [...gallery.querySelectorAll('figure')];
  legacyGalleryImages = figures.map((fig) => {
    const image = fig.querySelector('img');
    return {
      src: image?.currentSrc || image?.src || '',
      alt: image?.alt || '',
      caption: fig.querySelector('figcaption')?.textContent.trim() || image?.alt || '',
    };
  });
  const startIndex = figures.findIndex((fig) => fig.querySelector('img') === img);
  showLegacyImage(startIndex < 0 ? 0 : startIndex);
  legacyLightbox.classList.add('is-open');
  legacyLightbox.setAttribute('aria-hidden', 'false');
  legacyLightboxClose?.focus();
};

const closeLegacyLightbox = () => {
  if (!legacyLightbox) return;
  legacyLightbox.classList.remove('is-open');
  legacyLightbox.setAttribute('aria-hidden', 'true');
  legacyLightboxImage?.removeAttribute('src');
  lastLegacyTrigger?.focus();
};

document.querySelectorAll('.legacy-h5-gallery, .legacy-powerbi-gallery').forEach((gallery) => {
  gallery.querySelectorAll('img').forEach((img) => {
    img.addEventListener('click', () => {
      lastLegacyTrigger = img;
      openLegacyLightbox(gallery, img);
    });
  });
});

legacyLightboxClose?.addEventListener('click', closeLegacyLightbox);
legacyLightboxPrev?.addEventListener('click', () => showLegacyImage(legacyCurrentIndex - 1));
legacyLightboxNext?.addEventListener('click', () => showLegacyImage(legacyCurrentIndex + 1));
legacyLightbox?.addEventListener('click', (event) => {
  if (event.target === legacyLightbox) closeLegacyLightbox();
});
document.addEventListener('keydown', (event) => {
  if (!legacyLightbox?.classList.contains('is-open')) return;
  if (event.key === 'Escape') closeLegacyLightbox();
  else if (event.key === 'ArrowLeft') showLegacyImage(legacyCurrentIndex - 1);
  else if (event.key === 'ArrowRight') showLegacyImage(legacyCurrentIndex + 1);
});

window.addEventListener('load', () => {
  document.querySelectorAll('#home .reveal').forEach((item) => item.classList.add('visible'));
});

const profileCard = document.querySelector('[data-profile-card]');
if (profileCard) {
  const surface = profileCard.querySelector('.profile-card-surface');
  const setProfilePointer = (event) => {
    const rect = profileCard.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
    const px = (x / rect.width) * 100;
    const py = (y / rect.height) * 100;
    profileCard.style.setProperty('--profile-pointer-x', `${px}%`);
    profileCard.style.setProperty('--profile-pointer-y', `${py}%`);
    profileCard.style.setProperty('--profile-from-left', String(x / rect.width));
    profileCard.style.setProperty('--profile-from-top', String(y / rect.height));
    profileCard.style.setProperty('--profile-from-center', String(Math.min(1, Math.hypot(px - 50, py - 50) / 50)));
    profileCard.style.setProperty('--profile-rotate-x', `${((50 - px) / 5).toFixed(2)}deg`);
    profileCard.style.setProperty('--profile-rotate-y', `${((py - 50) / 4).toFixed(2)}deg`);
  };
  const resetProfilePointer = () => {
    profileCard.style.setProperty('--profile-pointer-x', '50%');
    profileCard.style.setProperty('--profile-pointer-y', '50%');
    profileCard.style.setProperty('--profile-from-left', '.5');
    profileCard.style.setProperty('--profile-from-top', '.5');
    profileCard.style.setProperty('--profile-from-center', '0');
    profileCard.style.setProperty('--profile-rotate-x', '0deg');
    profileCard.style.setProperty('--profile-rotate-y', '0deg');
  };
  profileCard.addEventListener('pointermove', setProfilePointer);
  profileCard.addEventListener('pointerleave', resetProfilePointer);
  profileCard.addEventListener('focus', () => profileCard.classList.add('is-focused'));
  profileCard.addEventListener('blur', () => profileCard.classList.remove('is-focused'));
  profileCard.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      const contact = profileCard.querySelector('.profile-card-contact');
      if (event.target === profileCard) {
        event.preventDefault();
        contact?.focus();
      }
    }
  });
  surface?.addEventListener('pointerenter', setProfilePointer);
}
