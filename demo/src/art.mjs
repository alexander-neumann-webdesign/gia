/**
 * The images in the previews: abstract graphics, calculated instead of photographed. As SVG they are
 * sharp at every size and weigh a few hundred bytes.
 */

const WIDTH = 1200;
const HEIGHT = 800;
const round = (value) => Math.round(value * 10) / 10;
const range = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join("");

const svg = (body, defs = "") =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">${defs && `<defs>${defs}</defs>`}${body}</svg>\n`;
const gradient = (id, from, to, direction = `x1="0" y1="0" x2="0" y2="1"`) =>
	`<linearGradient id="${id}" ${direction}><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const background = (fill) => `<rect width="${WIDTH}" height="${HEIGHT}" fill="${fill}"/>`;

/** Open rings, each turned a little further than the one inside. */
const rings = () =>
	svg(
		background("url(#a)") +
			`<g fill="none" stroke-width="34" stroke-linecap="round">${range(8, (i) => {
				const radius = 62 + i * 62;
				const length = round(2 * Math.PI * radius);
				const drawn = round(length * (0.5 + 0.28 * Math.sin(i * 1.9 + 1)));
				return `<circle cx="600" cy="400" r="${radius}" stroke="${i % 3 === 1 ? "url(#b)" : "#fff"}" stroke-opacity="${i % 3 === 1 ? 1 : round(0.9 - i * 0.09)}" stroke-dasharray="${drawn} ${round(length - drawn)}" transform="rotate(${i * 67 - 90} 600 400)"/>`;
			})}</g>`,
		gradient("a", "#2b45f5", "#7a4dff", `x1="0" y1="0" x2="1" y2="1"`) + gradient("b", "#ff8fb1", "#ffd36b", `x1="0" y1="0" x2="1" y2="1"`),
	);

/** Bars like an equaliser. */
const bars = () =>
	svg(
		background("#e8ebff") +
			range(15, (i) => {
				const height = round(180 + 230 * (1 + Math.sin(i * 0.72 + 0.6)) + 40 * Math.cos(i * 2.1));
				return `<rect x="${40 + i * 76}" y="${round(400 - height / 2)}" width="48" height="${height}" rx="24" fill="url(#${i % 4 === 2 ? "b" : "a"})"/>`;
			}),
		gradient("a", "#5a78ff", "#2a3bd6") + gradient("b", "#ff9a7a", "#ff5c8a"),
	);

/** Three discs that mix their colours. */
const discs = () =>
	svg(
		`${background("#1a1440")}<g style="mix-blend-mode:screen"><circle cx="440" cy="330" r="250" fill="url(#a)"/></g><g style="mix-blend-mode:screen"><circle cx="760" cy="330" r="250" fill="url(#b)"/></g><g style="mix-blend-mode:screen"><circle cx="600" cy="560" r="250" fill="url(#c)"/></g>`,
		gradient("a", "#ff4d6d", "#7a1fff") + gradient("b", "#2f6bff", "#00d0c6") + gradient("c", "#ffb340", "#ff3d81"),
	);

/** Stripes with round ends. */
const stripes = () =>
	svg(
		`${background("url(#a)")}<g transform="rotate(-38 600 400)">${range(13, (i) => {
			const width = round(420 + 330 * Math.abs(Math.sin(i * 1.31)));
			return `<rect x="${round(600 - width / 2 + 150 * Math.sin(i * 2.3))}" y="${-160 + i * 88}" width="${width}" height="58" rx="29" fill="${["#c6ffe2", "#5ff0b0", "#19c787"][i % 3]}" fill-opacity="${i % 2 ? 1 : 0.55}"/>`;
		})}</g>`,
		gradient("a", "#06281f", "#0c4a39"),
	);

/** A grid of dots that swells in the middle. */
const dots = () => {
	let points = "";
	for (let y = 0; y < 14; y++) {
		for (let x = 0; x < 21; x++) {
			const [cx, cy] = [30 + x * 57, 30 + y * 57];
			const distance = Math.hypot(cx - 760, cy - 340);
			const radius = round(3 + 23 * Math.exp(-((distance / 300) ** 2)));
			points += `<circle cx="${cx}" cy="${cy}" r="${radius}"/>`;
		}
	}
	return svg(`${background("#f3f1ff")}<g fill="url(#a)">${points}</g>`, `<linearGradient id="a" gradientUnits="userSpaceOnUse" x1="300" y1="0" x2="1100" y2="800"><stop stop-color="#7b5cff"/><stop offset=".55" stop-color="#ff5fa2"/><stop offset="1" stop-color="#ffb05c"/></linearGradient>`);
};

/** Quarter circles in a checkerboard. */
const tiles = () => {
	const size = 200;
	const colours = ["#ffd23f", "#ff6b4a", "#2438e8", "#ffffff"];
	let body = "";
	for (let y = 0; y < 4; y++) {
		for (let x = 0; x < 6; x++) {
			const turn = (x * 3 + y * 5 + ((x * y) % 3)) % 4;
			body += `<g transform="translate(${x * size} ${y * size}) rotate(${turn * 90} 100 100)"><rect width="200" height="200" fill="${["#14151c", "#1d1f2a"][(x + y) % 2]}"/><path d="M0 0h200A200 200 0 0 1 0 200z" fill="${colours[(x * 2 + y * 3) % 4]}"/></g>`;
		}
	}
	return svg(body);
};

/** Arcs that swing from one corner to the other. */
const swing = () =>
	svg(
		`${background("url(#a)")}<g fill="none" stroke="#fff" stroke-width="3">${range(26, (i) => {
			const shift = i * 46;
			return `<path d="M${-420 + shift} 860C${-40 + shift} ${round(500 - i * 9)} ${260 + shift} ${round(520 + i * 7)} ${520 + shift} -60" stroke-opacity="${round(0.25 + 0.75 * Math.abs(Math.sin(i * 0.32)))}"/>`;
		})}</g>`,
		gradient("a", "#ff4f8b", "#8b3dff", `x1="0" y1="0" x2="1" y2="1"`),
	);

/** Rounded squares, each a little further turned. */
const spiral = () =>
	svg(
		background("#111a4d") +
			range(12, (i) => {
				const size = 860 - i * 70;
				return `<rect x="${600 - size / 2}" y="${400 - size / 2}" width="${size}" height="${size}" rx="${round(size / 5)}" transform="rotate(${i * 7} 600 400)" fill="url(#a)" fill-opacity="${round(0.08 + i * 0.075)}"/>`;
			}),
		gradient("a", "#4be3ff", "#6a4dff", `x1="0" y1="0" x2="1" y2="1"`),
	);

/** The layout of a website: as a wireframe and as the finished design. */
const website = (isFinished) => {
	const line = "#b9bcc8";
	const box = (x, y, width, height, radius, fill) =>
		isFinished
			? `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}"/>`
			: `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${Math.min(radius, 6)}" fill="none" stroke="${line}" stroke-width="2.5"/>`;
	const image = (x, y, width, height, radius, fill) =>
		box(x, y, width, height, radius, fill) +
		(isFinished ? "" : `<path d="M${x} ${y}L${x + width} ${y + height}M${x + width} ${y}L${x} ${y + height}" stroke="${line}" stroke-width="1.5"/>`);
	const card = (x, fill) => image(x, 560, 310, 180, 20, fill) + box(x, 762, 180, 14, 7, "#fff");
	return svg(
		background(isFinished ? "#0f1016" : "#f7f7f9") +
			box(100, 56, 90, 22, 11, "#fff") +
			range(3, (i) => box(820 + i * 80, 60, 52, 14, 7, "#8d91a3")) +
			box(1062, 50, 58, 34, 17, "url(#a)") +
			box(100, 170, 420, 44, 12, "#fff") +
			box(100, 232, 330, 44, 12, "#fff") +
			box(100, 312, 380, 12, 6, "#6d7183") +
			box(100, 338, 340, 12, 6, "#6d7183") +
			box(100, 390, 168, 56, 28, "url(#a)") +
			box(284, 390, 140, 56, 28, "#23252f") +
			image(620, 150, 500, 340, 28, "url(#b)") +
			(isFinished ? `<circle cx="960" cy="320" r="118" fill="#fff" fill-opacity=".9"/><circle cx="800" cy="320" r="118" fill="#fff" fill-opacity=".35"/>` : "") +
			card(100, "url(#c)") + card(445, "url(#d)") + card(790, "url(#e)"),
		isFinished
			? gradient("a", "#7c8cff", "#4b5cff") + gradient("b", "#ff6a88", "#7a4dff", `x1="0" y1="0" x2="1" y2="1"`) + gradient("c", "#3d6bff", "#19c9c0") + gradient("d", "#ffb35c", "#ff5f7e") + gradient("e", "#a06bff", "#4b5cff")
			: "",
	);
};

/** @returns {[string, string][]} name and content of every file */
export const drawArt = () => [
	...[rings, bars, discs, stripes, dots, tiles, swing, spiral].map((draw, i) => [`art-${i + 1}.svg`, draw()]),
	["website-wireframe.svg", website(false)],
	["website-design.svg", website(true)],
];
