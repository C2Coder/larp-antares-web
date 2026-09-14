/**
 * Fallbacks for images that fail to load.
 *
 * Replaces the per-image onerror="..." attributes the markup used to carry:
 *   - gallery photo -> swapped for its alt text
 *   - any other image -> hidden
 *
 * Both of those are one-way, so a photo must only be given up on once it is
 * really gone - a dropped request gets a second try first.
 */
const RETRY_DELAY = 1000;
const retried = new WeakSet();

function handleFailure(img) {
  // An image waiting for a source (the lightbox one) has nothing to fall back
  // to. Note that src="" would not be empty here - the browser resolves it
  // against the page and fetches the HTML, so the attribute is left off in
  // the markup instead.
  const src = img.getAttribute("src");
  if (!src) return;

  // The photos run to half a megabyte, so a flaky connection drops one now
  // and then. Re-assigning the same src refetches it.
  if (!retried.has(img)) {
    retried.add(img);
    setTimeout(() => {
      img.src = src;
    }, RETRY_DELAY);
    return;
  }

  const galleryItem = img.closest(".gallery-item");
  if (galleryItem) {
    const caption = document.createElement("span");
    caption.className = "text-text-muted text-sm p-2 text-center";
    caption.textContent = img.alt;
    galleryItem.replaceChildren(caption);
  } else {
    img.style.display = "none";
  }
}

export function initImageFallbacks() {
  // Load errors do not bubble, so listen during the capture phase.
  document.addEventListener("error", (event) => {
    if (event.target instanceof HTMLImageElement) handleFailure(event.target);
  }, true);

  // This module is deferred, so the eager images near the top of the page -
  // the nav logo and the hero - can have failed before the listener above
  // existed. A finished image with no intrinsic size is one of those.
  for (const img of document.images) {
    if (img.complete && img.naturalWidth === 0) handleFailure(img);
  }
}
