const SQUARE = 4;

// A sheet of small squares that remembers which parts of the drawing are taken. Looking up a square
// is much faster than comparing a point with every line and name drawn so far.
export function createUsedSpace(width, height) {
  const columns = Math.ceil(width / SQUARE) + 1;
  const rows = Math.ceil(height / SQUARE) + 1;
  const used = new Uint8Array(columns * rows);

  function mark({ left, right, top, bottom }, isPart) {
    for (let row = Math.max(0, Math.ceil(top / SQUARE)); row < rows && row * SQUARE <= bottom; row += 1) {
      for (let column = Math.max(0, Math.ceil(left / SQUARE));
        column < columns && column * SQUARE <= right; column += 1) {
        if (isPart(column * SQUARE, row * SQUARE)) used[row * columns + column] = 1;
      }
    }
  }

  return {
    markBox: (box) => mark(box, () => true),
    markCircle(x, y, radius) {
      mark({ left: x - radius, right: x + radius, top: y - radius, bottom: y + radius },
        (squareX, squareY) => Math.hypot(squareX - x, squareY - y) <= radius);
    },
    isUsed(x, y) {
      const [column, row] = [Math.round(x / SQUARE), Math.round(y / SQUARE)];
      return column >= 0 && column < columns && row >= 0 && row < rows && used[row * columns + column] === 1;
    },
  };
}
