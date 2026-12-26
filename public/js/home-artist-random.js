(() => {
  const carousel = document.getElementById('artists-carousel');
  if (!carousel) return;
  let artistImagePools;
  try { artistImagePools = JSON.parse(carousel.dataset.artistImagePools || '{}'); } catch { return; }
  // Randomize the artist order to avoid always favoring the first artists.
  // The visual cards themselves keep their existing order in the carousel.
  const cards = [...carousel.querySelectorAll('.artist-card')];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  const neutralPhoto = 'https://Artbroker.b-cdn.net/Gallery/20240322_135904.jpg';
  const maxSold = 3;
  let soldCount = 0;
  function markSold(card, sold) {
    card.dataset.sold = String(sold);
    const ribbon = card.querySelector('.artist-card-sold-clip');
    if (ribbon) ribbon.hidden = !sold;
  }
  // The first visible previews start loading immediately. The rest remain lazy.
  // A loading cue prevents slow CDN requests from leaving unexplained blank cards.
  const visibleCards = new Set([...carousel.querySelectorAll('.artist-card')].slice(0, 3));
  function setImageState(image, state) {
    const frame = image.closest('.artist-card-picture');
    if (frame) {
      frame.dataset.imageState = state;
      frame.setAttribute('aria-busy', String(state === 'loading'));
    }
  }
  carousel.addEventListener('load', (event) => {
    const image = event.target;
    if (image instanceof HTMLImageElement && image.naturalWidth) setImageState(image, 'ready');
  }, true);

  // Runs before the deferred infinite-carousel setup so clones use the same image.
  cards.forEach((card) => {
    const image = card.querySelector('img');
    const artist = card.hash.slice(1);
    const pool = artistImagePools[artist] || [];
    if (!image) return;
    card.dataset.artist = artist;
    const available = pool.filter((work) => !work.sold);
    const original = image.getAttribute('src');
    const fallback = available.find((work) => new URL(work.src).href === new URL(original).href)
      || available[0] || { src: neutralPhoto, sold: false };
    const candidates = soldCount < maxSold ? pool : available;
    const choice = candidates.length
      ? candidates[Math.floor(Math.random() * candidates.length)] : fallback;

    const frame = document.createElement('div');
    frame.className = 'artist-card-picture';
    frame.dataset.imageState = 'loading';
    frame.setAttribute('aria-busy', 'true');
    if (visibleCards.has(card)) image.loading = 'eager';
    image.before(frame);
    frame.append(image);
    const clip = document.createElement('div');
    clip.className = 'artist-card-sold-clip';
    const ribbon = document.createElement('div');
    ribbon.className = 'artist-card-sold-ribbon';
    ribbon.textContent = window.ArtbrokerLanguage?.text('Verkocht') ?? 'Verkocht';
    clip.append(ribbon);
    frame.append(clip);
    image.dataset.fallbackSrc = fallback.src;
    markSold(card, choice.sold);
    if (choice.sold) soldCount++;
    image.src = choice.src;
    if (image.complete && image.naturalWidth) setImageState(image, 'ready');
  });
  // If a file is removed, every clone of the affected artist gets the same
  // available fallback, or a neutral gallery photo if no available work remains.
  carousel.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.dataset.fallbackSrc) return;
    const card = image.closest('.artist-card');
    if (!card) return;
    const fallback = new URL(image.dataset.fallbackSrc).href;
    const neutral = new URL(neutralPhoto).href;
    const replacement = image.src === fallback ? neutral : fallback;
    if (image.src === replacement || image.src === neutral) {
      setImageState(image, 'unavailable');
      return;
    }
    carousel.querySelectorAll('.artist-card').forEach((copy) => {
      if (copy.dataset.artist !== card.dataset.artist) return;
      markSold(copy, false);
      const photo = copy.querySelector('img');
      if (photo && photo.src !== replacement) {
        setImageState(photo, 'loading');
        photo.src = replacement;
        if (photo.complete && photo.naturalWidth) setImageState(photo, 'ready');
      }
    });
  }, true);
})();
