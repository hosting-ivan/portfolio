// Scrolling browser tab title (respects prefers-reduced-motion)
(function () {
  const script = document.currentScript;
  const text = script && script.dataset.title;
  if (!text) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const interval = 110;
  const visibleLetters = 50;
  const length = text.length;
  let cursor = 0;

  setInterval(() => {
    cursor = (cursor + 1) % length;
    const end = cursor + visibleLetters;

    document.title = end < length
      ? text.substring(cursor, end)
      : text.substring(cursor) + text.substring(0, end - length);
  }, interval);
})();
