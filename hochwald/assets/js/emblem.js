export const HOCHWALD_MARK_PATH = 'M3 53 21 22 29 34 41 10 61 53ZM11 53 15 47 13 47.5 17 40 15.5 40.5 19.5 34 22 41 20 40.5 23 47 21 47 25 53ZM27 53 31 45 29 45.5 33 37 31.5 37.5 35.5 29 38.5 38 36.5 37.5 40 45 38 45 42 53ZM43 53 47 46 45 46.5 49 39 47.5 39.5 51.5 33 54.5 39.5 52.5 39 56 46 54 46 58 53ZM3 57H61V60H3Z';

export function drawHochwaldMark(context, x, y, size, color = '#f4f5f2') {
  const path = new Path2D(HOCHWALD_MARK_PATH);
  context.save();
  context.translate(x, y);
  context.scale(size / 64, size / 64);
  context.fillStyle = color;
  context.fill(path, 'evenodd');
  context.restore();
}
