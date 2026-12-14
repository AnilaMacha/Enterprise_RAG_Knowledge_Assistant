document
  .querySelectorAll(".logo")
  .forEach(
    (e) =>
      (e.innerHTML =
        '<svg viewBox="0 0 60 56" fill="currentColor"><path d="M1 46L25 4Q30 -3 35 4L59 46Q61 51 55 51H45L30 24L15 51H5Q-1 51 1 46"/><path fill="#56b7a2" d="M21 51L30 35L39 51Z"/></svg>'),
  );
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
new ResizeObserver(() => {
  let w = (canvas.width = canvas.clientWidth * 2),
    h = (canvas.height = canvas.clientHeight * 2);
  if (!w) return;
  let seed = 48,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ["#e2efea", "#d3e7e1", "#badbd3", "#93c2ba", "#679f99", "#387b78"].forEach(
    (color, i) => {
      ctx.fillStyle = color;
      let drift = 0;
      for (let x = 0; x < w; x++) {
        let t = x / w;
        drift = 0.975 * drift + (r() - 0.5) * 3;
        let y =
          h *
            (0.21 +
              i * 0.137 +
              (0.56 - i * 0.024) * Math.sin(t * Math.PI) +
              0.056 * Math.sin(t * 17 + i * 4) +
              0.028 * Math.cos(t * 35 + i)) +
          drift;
        ctx.fillRect(x, y, 1, h);
        if (i > 1 && r() < 0.22) {
          let size = h * (0.012 + r() ** 3 * 0.025 * i);
          for (let j = 0; j < size + 3; j += 2) {
            let a = j * 0.19 * (0.3 + r() * 0.7);
            ctx.fillRect(x - a, y - size + j, a * 2 + 1, 3);
          }
        }
      }
    },
  );
  let g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#fbfcfa");
  g.addColorStop(1, "#fbfcfa11");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}).observe(canvas);
