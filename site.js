(() => {
  'use strict';

  const albums = [
    {
      title: 'Everyday objects',
      photos: [
        ['tennis', 'Tennis ball'],
        ['book', 'Hardcover book'],
        ['cube', 'Wooden block'],
        ['tape', 'Adhesive tape'],
        ['ball', 'Foam sphere'],
        ['card', 'Flat card']
      ]
    },
    {
      title: 'Tools and containers',
      poster: 'hammer',
      photos: [
        ['hammer', 'Claw hammer'],
        ['drill', 'Power drill'],
        ['bottle', 'Water bottle'],
        ['can', 'Aerosol can'],
        ['bowl', 'Ceramic bowl'],
        ['rack', 'Wooden stand']
      ]
    },
    {
      title: 'Bottle cap unscrewing',
      poster: 'cap-6',
      photos: [
        ['cap-1', 'Initial grasp on bottle cap'],
        ['cap-2', 'Fingertip rotation stroke'],
        ['cap-3', 'Release and reposition'],
        ['cap-4', 'Continued unscrewing cycle'],
        ['cap-6', 'Cap loosened from threads'],
        ['cap-7', 'Cap removed from bottle']
      ]
    }
  ];
  const videos = (window.shockdexVideos || []).filter(item =>
    item && item.title && /^[a-z0-9][a-z0-9_.-]*\.mp4$/i.test(item.file)
  );
  const get = selector => document.querySelector(selector);
  const watch = get('#watch');
  const filters = get('.filters');
  const media = get('#media');
  const viewer = get('#viewer');
  const player = get('.stage video');
  const photo = get('.stage img');
  const caption = get('.caption');
  const thumbnails = get('.thumbnails');
  let activeAlbum;
  let currentIndex = 0;

  const photoPath = key => `images/${key}.webp`;
  const posterPath = entry => /^(?:images|videos)\/[a-z0-9][a-z0-9_.-]*\.(webp|png|jpe?g)$/i.test(entry.poster)
    ? entry.poster : '';

  function syncGridCount() {
    const visible = Array.from(media.children).filter(card => !card.hidden).length;
    media.dataset.count = String(visible);
  }

  function cardFor(entry) {
    const isPhoto = Boolean(entry.photos);
    const card = get('#card').content.firstElementChild.cloneNode(true);
    const poster = isPhoto ? photoPath(entry.poster || entry.photos[0][0]) : posterPath(entry);
    card.dataset.type = isPhoto ? 'photo' : 'video';
    card.querySelector('use').setAttribute('href', isPhoto ? '#photos' : '#play');
    card.querySelector('.card-title').textContent = entry.title;
    card.querySelector('.card-meta').textContent = isPhoto
      ? `${entry.photos.length} photographs`
      : [entry.montage ? 'Photo montage' : 'Video', entry.duration].filter(Boolean).join(' · ');
    if (poster) {
      const image = new Image();
      image.alt = '';
      image.loading = 'lazy';
      image.src = poster;
      card.querySelector('.poster').prepend(image);
    } else {
      const preview = document.createElement('video');
      preview.preload = 'metadata';
      preview.playsInline = true;
      preview.muted = true;
      preview.setAttribute('aria-hidden', 'true');
      preview.src = `videos/${entry.file}#t=0.1`;
      card.querySelector('.poster').prepend(preview);
    }
    card.addEventListener('click', () => openEntry(entry));
    media.append(card);
  }

  function showPhoto(index) {
    if (!activeAlbum) return;
    const items = activeAlbum.photos;
    currentIndex = (index + items.length) % items.length;
    const [key, name] = items[currentIndex];
    photo.src = photoPath(key);
    photo.alt = `ShockDex experiment: ${name.toLowerCase()}.`;
    caption.textContent = `${currentIndex + 1} / ${items.length}  ·  ${name}`;
    Array.from(thumbnails.children).forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === currentIndex));
    });
  }

  function openEntry(entry) {
    const isPhoto = Boolean(entry.photos);
    activeAlbum = isPhoto ? entry : null;
    get('#media-title').textContent = entry.title;
    get('.arrows').hidden = !isPhoto;
    thumbnails.hidden = !isPhoto;
    photo.hidden = !isPhoto;
    player.hidden = isPhoto;
    if (isPhoto) {
      entry.photos.forEach(([key, name], i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', name);
        const img = new Image();
        img.src = photoPath(key);
        img.alt = '';
        button.append(img);
        button.addEventListener('click', () => showPhoto(i));
        thumbnails.append(button);
      });
      showPhoto(0);
    } else {
      player.setAttribute('aria-label', entry.title);
      if (posterPath(entry)) player.poster = posterPath(entry);
      player.src = `videos/${entry.file}`;
      caption.textContent = entry.caption || [entry.montage ? 'Photo montage' : 'Video', entry.duration].filter(Boolean).join(' · ');
    }
    viewer.showModal();
    if (!isPhoto) player.play().catch(() => { /* Native controls remain available. */ });
  }

  player.addEventListener('error', () => {
    if (player.hasAttribute('src')) caption.textContent = 'This video could not be loaded. Please try again later.';
  });
  get('.close').addEventListener('click', () => viewer.close());
  get('.prev').addEventListener('click', () => showPhoto(currentIndex - 1));
  get('.next').addEventListener('click', () => showPhoto(currentIndex + 1));
  viewer.addEventListener('keydown', event => {
    if (!activeAlbum) return;
    if (event.key === 'ArrowLeft') showPhoto(currentIndex - 1);
    if (event.key === 'ArrowRight') showPhoto(currentIndex + 1);
  });
  let startX = null;
  photo.addEventListener('touchstart', e => {
    startX = e.touches.length === 1 ? e.touches[0].clientX : null;
  }, { passive: true });
  photo.addEventListener('touchend', e => {
    if (startX === null) return;
    const distance = e.changedTouches[0].clientX - startX;
    if (Math.abs(distance) > 44) showPhoto(currentIndex + (distance < 0 ? 1 : -1));
    startX = null;
  });
  viewer.addEventListener('click', e => {
    if (e.target !== viewer) return;
    const b = viewer.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (player.hasAttribute('src')) {
      player.pause();
      player.removeAttribute('src');
      player.removeAttribute('poster');
      player.load();
    }
    photo.removeAttribute('src');
    thumbnails.replaceChildren();
    activeAlbum = null;
  });

  [...videos, ...albums].forEach(cardFor);
  syncGridCount();
  if (videos.length) {
    watch.hidden = false;
    watch.querySelector('span').textContent = videos[0].montage ? 'Play photo reel' : 'Watch video';
    watch.addEventListener('click', () => openEntry(videos[0]));
    filters.hidden = false;
    filters.addEventListener('click', e => {
      const selected = e.target.closest('button');
      if (!selected) return;
      const type = selected.dataset.filter;
      for (const button of filters.children) button.setAttribute('aria-pressed', String(selected === button));
      for (const card of media.children) card.hidden = type !== 'all' && card.dataset.type !== type;
      syncGridCount();
    });
  }

  function markSection() {
    const hash = location.hash || '#overview';
    for (const link of document.querySelectorAll('nav a')) {
      if (link.hash === hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('hashchange', markSection);
  markSection();
})();
