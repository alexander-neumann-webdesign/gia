/**
 * The nautical chart on the overview: every category is an island, every component a place on it.
 * The coastlines and depth contours are calculated from the number of components, so a new one makes its
 * island grow. Everything is deterministic: the same categories always draw the same chart.
 */

const WIDTH = 1200;
const HEIGHT = 680;
const CELL = 16;
const ROW = 24;
// Distance from the centre of an island in relation to its size. 1 is the coastline.
const DEPTHS = [1.75, 1.42, 1.18];

/** Lets the coastline meander. */
const roughness = (x, y) =>
	0.09 * Math.sin(x / 37 + y / 61) + 0.07 * Math.sin(y / 23 - x / 71) + 0.05 * Math.sin((x + y) / 17) + 0.04 * Math.cos((x - y) / 13);

const createField = (islands) => (x, y) => {
	let sum = 0;
	for (const { at, rx, ry } of islands) sum += Math.exp(-7 * Math.hypot((x - at[0]) / rx, (y - at[1]) / ry));
	return -Math.log(sum) / 7 + roughness(x, y);
};

/** The closed curves around everything that is nearer than `level` (marching squares). */
const trace = (field, level) => {
	const columns = Math.ceil(WIDTH / CELL) + 3;
	const rows = Math.ceil(HEIGHT / CELL) + 3;
	const value = (i, j) => (i === 0 || j === 0 || i === columns || j === rows ? 9 : field((i - 1) * CELL, (j - 1) * CELL)) - level;

	const next = new Map();
	const points = new Map();
	const crossing = (i1, j1, i2, j2) => {
		const [a, b] = [value(i1, j1), value(i2, j2)];
		const t = a / (a - b);
		const key = `${i1},${j1},${i2},${j2}`;
		points.set(key, [(i1 - 1 + (i2 - i1) * t) * CELL, (j1 - 1 + (j2 - j1) * t) * CELL]);
		return key;
	};

	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < columns; i++) {
			const inside = [value(i, j) < 0, value(i + 1, j) < 0, value(i + 1, j + 1) < 0, value(i, j + 1) < 0];
			const top = () => crossing(i, j, i + 1, j);
			const right = () => crossing(i + 1, j, i + 1, j + 1);
			const bottom = () => crossing(i, j + 1, i + 1, j + 1);
			const left = () => crossing(i, j, i, j + 1);
			const sides = [top, right, bottom, left];
			// Walks around the cell: a curve starts where it goes inside, and ends where it comes out
			const enter = [];
			const leave = [];
			for (let side = 0; side < 4; side++) {
				const from = inside[side];
				const to = inside[(side + 1) % 4];
				if (!from && to) enter.push(sides[side]());
				if (from && !to) leave.push(sides[side]());
			}
			enter.forEach((key, n) => next.set(key, leave[n]));
		}
	}

	const curves = [];
	while (next.size) {
		const [start] = next.keys();
		const curve = [];
		for (let key = start; next.has(key); ) {
			const following = next.get(key);
			curve.push(points.get(key));
			next.delete(key);
			key = following;
		}
		if (curve.length > 5) curves.push(curve);
	}
	return curves;
};

/** Curves through the middle of each segment. Relative whole numbers keep the path short. */
const toPath = (curves) =>
	curves
		.map((curve) => {
			const middle = (n) => {
				const [a, b] = [curve[n % curve.length], curve[(n + 1) % curve.length]];
				return [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)];
			};
			const pair = ([x, y], [x0, y0]) => `${Math.round(x) - x0}${y - y0 < -0.5 ? "" : " "}${Math.round(y) - y0}`;
			let current = middle(0);
			let path = `M${current.join(" ")}`;
			for (let n = 1; n <= curve.length; n++) {
				const end = middle(n);
				path += `q${pair(curve[n % curve.length], current)} ${pair(end, current)}`;
				current = end;
			}
			return `${path}z`;
		})
		.join("");

export function drawChart(categories) {
	const islands = categories.map(({ name, id, at, components }) => ({
		name, id, at, components,
		rx: 62 + Math.max(...components.map((component) => component.name.length)) * 4.2,
		ry: 30 + (components.length * ROW) / 2,
	}));
	const field = createField(islands);

	const names = islands
		.map(({ name, id, at: [x, y], ry, components }) => {
			const top = y - ((components.length - 1) * ROW) / 2;
			const places = components
				.map((component, i) => {
					// Alternating, like places that are scattered over an island
					const left = Math.round(x - 34 - component.name.length * 1.6 + (i % 2 ? 9 : -9));
					return `<a href="pages/${component.name}.html" tabindex="-1"><circle cx="${left}" cy="${top + i * ROW}" r="3.5"/><text x="${left + 10}" y="${top + i * ROW + 4.5}">${component.name}</text></a>`;
				})
				.join("");
			return `<a class="chart__sea" href="#${id}" tabindex="-1"><text x="${x}" y="${Math.round(y - ry * 1.22 - 6)}">${name.replace("&", "&amp;")}</text></a>${places}`;
		})
		.join("\n\t\t\t\t");

	const lines = [];
	for (let x = 100; x < WIDTH; x += 200) lines.push(`M${x} 0V${HEIGHT}`);
	for (let y = 140; y < HEIGHT; y += 200) lines.push(`M0 ${y}H${WIDTH}`);

	// The same links follow below as a list, so this is only a picture for screen readers and the keyboard
	return `<div class="chart" aria-hidden="true">
			<svg viewBox="0 0 ${WIDTH} ${HEIGHT}">
				${DEPTHS.map((level, i) => `<path class="chart__depth-${i + 1}" d="${toPath(trace(field, level))}"/>`).join("\n\t\t\t\t")}
				<path class="chart__land" d="${toPath(trace(field, 1))}"/>
				<path class="chart__grid" d="${lines.join("")}"/>
				<g class="chart__rose" transform="translate(575 590)">
					<circle r="52"/><circle class="ticks" r="47"/><circle r="30"/>
					<path d="M0-62 6-30H-6zM0-26V26M-26 0H26"/><text y="-68">N</text>
				</g>
				${names}
			</svg>
		</div>`;
}
