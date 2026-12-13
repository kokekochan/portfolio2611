// A field of streamlines moves independently of the camera. The two
// projected rotors are its emitters, even when the viewport changes shape.
export function airflow(layer) {
  const ctx = layer.getContext('2d');
  if (!ctx) return () => {};
  let w, h;
  return function paint(time, progress, origins) {
    if (w !== layer.clientWidth || h !== layer.clientHeight) {
      w = layer.clientWidth;
      h = layer.clientHeight;
      const d = Math.min(devicePixelRatio, 1.5);
      layer.width = w * d;
      layer.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    ctx.clearRect(0, 0, w, h);
    if (progress >= 0.57) return;
    ctx.globalCompositeOperation = 'lighter';
    const fade = Math.min(1, (0.57 - progress) / 0.28);
    origins.forEach(([x, y], side) => {
      const amplitude = Math.min(h * 0.11, w * 0.115);
      const phase = time * 0.63 + side * 2;
      const end = side === 0 ? w + 40 : -40;
      const span = end - x;
      const tone = side ? '182,255,124' : '206,255,200';
      const gradient = ctx.createLinearGradient(x, y, end, y);
      gradient.addColorStop(0, 'rgba(' + tone + ',0)');
      gradient.addColorStop(0.24, 'rgba(' + tone + ',.57)');
      gradient.addColorStop(0.66, 'rgba(' + tone + ',.95)');
      gradient.addColorStop(1, 'rgba(' + tone + ',.24)');
      ctx.strokeStyle = gradient;
      for (let j = 0; j < 29; j++) {
        const f = j / 28 - 0.5;
        const spread = amplitude * f;
        const bend = amplitude * Math.sin(phase + f * 2.7);
        const base = side ? h * 0.85 : h * 0.28;
        ctx.beginPath();
        ctx.moveTo(x, y + spread * 0.8);
        ctx.bezierCurveTo(
          x + span * 0.43,
          y + spread + bend * 0.55,
          x + span * 0.56,
          base + spread * 1.6 - bend * 0.86,
          end,
          base + bend + spread,
        );
        ctx.globalAlpha = fade * (0.085 + 0.15 * Math.pow(Math.cos(f * 3), 3));
        ctx.lineWidth = 0.72;
        ctx.stroke();
        ctx.setLineDash([6 + (j % 8), 130 + j * 7]);
        ctx.lineDashOffset = -time * (52 + j * 2) - j * 43;
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = 0.48 * fade;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  };
}
