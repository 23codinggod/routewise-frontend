export const radiusOf = (stop) => 7 + Math.min(stop.routeCount, 7);

// Central Accra is crowded and the edges are empty. Mixing each stop's real position with its
// place in the order (first, second, third...) spreads the centre without moving stops past each other.
function spread(values, evenness) {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  const first = sorted[0];
  const range = sorted.at(-1) - first || 1;
  return (value) => {
    const real = (value - first) / range;
    const order = sorted.indexOf(value) / (sorted.length - 1 || 1);
    return (1 - evenness) * real + evenness * order;
  };
}

export function collectPlaces(routes) {
  const places = new Map();
  for (const { origin, destination } of routes) {
    for (const area of [origin, destination]) {
      const place = places.get(area.id) ?? { ...area, routeCount: 0 };
      place.routeCount += 1;
      places.set(area.id, place);
    }
  }
  // The busiest stops choose their spot first.
  return [...places.values()].sort((a, b) => b.routeCount - a.routeCount || a.id - b.id);
}

// Every stop takes the free grid point nearest to where it belongs.
export function placeStops(places, grid, evenness) {
  const acrossFor = spread(places.map((place) => place.longitude), evenness);
  const downFor = spread(places.map((place) => -place.latitude), evenness);
  const stops = [];

  for (const place of places) {
    const target = {
      column: grid.left + acrossFor(place.longitude) * (grid.right - grid.left),
      row: grid.top + downFor(-place.latitude) * (grid.bottom - grid.top),
    };
    // Used when no point is free, which happens while the page is still very narrow.
    let best = { column: Math.round(target.column), row: Math.round(target.row), distance: Infinity };
    for (let column = grid.left; column <= grid.right; column += 1) {
      for (let row = grid.top; row <= grid.bottom; row += 1) {
        const isFree = stops.every((stop) =>
          Math.abs(stop.column - column) >= grid.columnsApart || Math.abs(stop.row - row) >= grid.rowsApart);
        const distance = Math.hypot(column - target.column, row - target.row);
        if (isFree && distance < best.distance) best = { column, row, distance };
      }
    }
    stops.push({ ...place, column: best.column, row: best.row });
  }
  return stops;
}

