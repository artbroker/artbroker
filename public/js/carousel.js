const carouselIds = {
  artists: 'artists-carousel',
  media: 'media-carousel'
};

function setupInfiniteCarousel(carousel) {
  if (!carousel || carousel.dataset.infiniteReady === 'true') {
    return;
  }

  carousel.dataset.infiniteReady = 'true';

  const originalItems = Array.from(carousel.children);

  originalItems.forEach((item) => {
    const clone = item.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.tabIndex = -1;
    carousel.appendChild(clone);
  });

  let paused = false;
  const speed = 0.22;

  const getLoopWidth = () => carousel.children[originalItems.length].offsetLeft - carousel.children[0].offsetLeft;

  function normalizeScroll() {
    const loopWidth = getLoopWidth();

    if (carousel.scrollLeft >= loopWidth) {
      carousel.scrollLeft -= loopWidth;
    }

    if (carousel.scrollLeft < 0) {
      carousel.scrollLeft += loopWidth;
    }
  }

  function tick() {
    if (!paused && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      carousel.scrollLeft += speed;
      normalizeScroll();
    }

    requestAnimationFrame(tick);
  }

  const wrapper = carousel.closest('.carousel-wrap') || carousel;

  wrapper.addEventListener('mouseenter', () => { paused = true; });
  wrapper.addEventListener('mouseleave', () => { paused = false; });
  wrapper.addEventListener('focusin', () => { paused = true; });
  wrapper.addEventListener('focusout', () => { paused = false; });

  tick();
}

function setupDragScroll(carousel) {
  if (!carousel || carousel.dataset.dragReady === 'true') {
    return;
  }

  const dragMode = carousel.dataset.dragScroll;
  const isTouchLike = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  if (dragMode === 'touch' && !isTouchLike) {
    return;
  }

  carousel.dataset.dragReady = 'true';

  let isDown = false;
  let startX = 0;
  let scrollLeft = 0;
  let justDragged = false;

  carousel.addEventListener('pointerdown', (event) => {
    isDown = true;
    justDragged = false;
    startX = event.clientX;
    scrollLeft = carousel.scrollLeft;
    carousel.setPointerCapture(event.pointerId);
  });

  carousel.addEventListener('pointermove', (event) => {
    if (!isDown) return;

    const delta = event.clientX - startX;

    if (Math.abs(delta) > 12) {
      justDragged = true;
      carousel.dataset.justDragged = 'true';
    }

    carousel.scrollLeft = scrollLeft - delta;
  });

  function endDrag(event) {
    if (!isDown) return;
    isDown = false;

    if (carousel.hasPointerCapture(event.pointerId)) {
      carousel.releasePointerCapture(event.pointerId);
    }

    window.setTimeout(() => {
      justDragged = false;
      carousel.dataset.justDragged = 'false';
    }, 120);
  }

  carousel.addEventListener('pointerup', endDrag);
  carousel.addEventListener('pointercancel', endDrag);
  carousel.addEventListener('mouseleave', () => {
    isDown = false;
  });
}

function initCarousels() {
  document.querySelectorAll('[data-carousel]').forEach((button) => {
    if (button.dataset.carouselReady === 'true') {
      return;
    }

    button.dataset.carouselReady = 'true';

    button.addEventListener('click', () => {
      const carousel = document.getElementById(carouselIds[button.dataset.carousel]);

      if (!carousel) {
        return;
      }

      const direction = Number(button.dataset.dir);
      const first = carousel.children[0];
      const second = carousel.children[1];
      const amount = first && second ? second.offsetLeft - first.offsetLeft : Math.min(carousel.clientWidth * 0.82, 560);

      if (carousel.id === carouselIds.artists && carousel.dataset.infiniteReady === 'true') {
        // A backward arrow at the first tile should wrap seamlessly to the
        // duplicate row, not look like a dead control.
        const originals = carousel.children.length / 2;
        const loop = carousel.children[originals].offsetLeft - first.offsetLeft;
        let current = carousel.scrollLeft;
        if (current >= loop) {
          current %= loop;
          carousel.scrollTo({ left: current, behavior: 'instant' });
        }
        if (direction < 0 && current < amount / 2) {
          current += loop;
          carousel.scrollTo({ left: current, behavior: 'instant' });
        }
        const target = (Math.round(current / amount) + direction) * amount;
        carousel.scrollTo({ left: target, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      } else {
        carousel.scrollBy({ left: amount * direction, behavior: 'smooth' });
      }
    });
  });

  setupInfiniteCarousel(document.getElementById('artists-carousel'));
  document.querySelectorAll('[data-drag-scroll]').forEach(setupDragScroll);
}

window.addEventListener('DOMContentLoaded', initCarousels);
document.addEventListener('partialsLoaded', initCarousels);
