/**
 * The illustrations on the overview: every component as a small abstract interface of 320 x 200.
 *
 * At rest they show the state that says most. On hover they act out what the component does:
 * - `to()` moves something to another place and keeps it there,
 * - `play()` lets something that is already there appear once more.
 *
 * The classes are colours: c = card, r = raised, b = placeholder for text, t = strong text, k = key element,
 * i = on top of a key element, a = accent, l = line. The gradients g1 to g4 stand for images.
 */

const rect = (name, x, y, width, height, radius = 4) => `<rect class="${name}" x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"/>`;
const circle = (name, x, y, radius) => `<circle class="${name}" cx="${x}" cy="${y}" r="${radius}"/>`;
const path = (name, d) => `<path class="${name}" d="${d}"/>`;
const text = (x, y, content, size, name = "t", anchor = "middle") => `<text class="${name}" x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${content}</text>`;
const bar = (x, y, width, height = 6) => rect("b", x, y, width, height, height / 2);
const title = (x, y, width, height = 8) => rect("t", x, y, width, height, height / 2);
const image = (gradient, x, y, width, height, radius = 8) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="url(#${gradient})"/>`;
const clip = (id, x, y, width, height, radius, content) =>
	`<clipPath id="v-${id}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}"/></clipPath><g clip-path="url(#v-${id})">${content}</g>`;

const motion = (kind, { x, y, scale, scaleX, rotate, opacity, from, delay, origin }, content) => {
	const styles = [
		x && `--x:${x}px`, y && `--y:${y}px`, scale !== undefined && `--s:${scale}`, scaleX !== undefined && `--sx:${scaleX}`, rotate && `--r:${rotate}deg`,
		opacity !== undefined && `--o:${opacity}`, from !== undefined && `--from:${from}`, delay && `--d:${delay}s`, origin && `--at:${origin}`,
	].filter(Boolean);
	return `<g class="${kind}" style="${styles.join(";")}">${content}</g>`;
};
const to = (values, content) => motion("to", values, content);
const play = (values, content) => motion("play", { opacity: 0, ...values }, content);

/** A browser window that is cut off at the lower edge. */
const page = (id, content) => clip(id, 50, 32, 220, 190, 14, rect("c", 50, 32, 220, 190, 14) + content) + rect("edge", 50, 32, 220, 190, 14);
const cursor = (x, y) => `<path class="pointer" d="M${x} ${y}l0 19 5-4.500 3.500 8 3.500-1.500-3.500-8 6.500-.5z"/>`;
const check = (x, y, name = "li") => path(name, `M${x} ${y}l3.500 3.500 6.500-7`);

const shapes = {
	circle: (name, x, y) => circle(name, x + 14, y + 14, 13),
	square: (name, x, y) => rect(name, x + 1, y + 1, 26, 26, 6),
	triangle: (name, x, y) => path(name, `M${x + 14} ${y + 2}L${x + 27} ${y + 26}H${x + 1}z`),
};
const chips = rect("k", 62, 30, 44, 18, 9) + rect("r", 112, 30, 44, 18, 9) + rect("r", 162, 30, 44, 18, 9);
const cell = (x, y, shape, name) => rect("c", x, y, 44, 48, 9) + shapes[shape](name, x + 8, y + 10);
const cellAt = (i) => [62 + (i % 4) * 51, 62 + Math.floor(i / 4) * 56];

export const vignettes = {
	Header: page("header",
		to({ y: -30 }, title(70, 92, 110) + bar(70, 110, 180) + bar(70, 124, 160) + image("g1", 70, 144, 180, 80, 10)) +
		to({ y: -36 }, rect("r", 50, 32, 220, 34, 0) + title(66, 45, 26) + bar(178, 46, 20) + bar(204, 46, 20) + bar(230, 46, 20))),

	OffCanvasMenu: page("off-canvas",
		title(170, 60, 70) + bar(170, 80, 84) + bar(170, 94, 72) + image("g2", 170, 114, 84, 80, 10) +
		play({ x: -100, opacity: 1 }, rect("k", 50, 32, 98, 190, 0) + rect("i", 66, 54, 40, 8, 4) + rect("i dim", 66, 78, 56, 6, 3) + rect("i dim", 66, 94, 46, 6, 3) + rect("i dim", 66, 110, 52, 6, 3))),

	Accordion: rect("c", 60, 28, 200, 144, 14) + title(76, 46, 84) + path("la", "M234 50h10") +
		play({ y: -8 }, bar(76, 66, 150) + bar(76, 80, 128)) +
		play({ y: -32, opacity: 1 }, path("hair", "M76 100h168M76 136h168") + title(76, 114, 66) + path("l", "M234 118h10M239 113v10") + title(76, 150, 96) + path("l", "M234 154h10M239 149v10")),

	Tabs: rect("r", 75, 36, 170, 32, 16) + to({ x: 54 }, rect("k", 79, 40, 54, 24, 12)) +
		rect("on", 93, 49, 26, 6, 3) + bar(147, 49, 26) + bar(201, 49, 26) + rect("c", 60, 82, 200, 90, 14) +
		play({ x: 24 }, title(78, 100, 70) + bar(78, 120, 164) + bar(78, 134, 140) + bar(78, 148, 96)),

	BottomSheet: clip("sheet", 112, 20, 96, 190, 18, rect("r", 112, 20, 96, 190, 18) + title(126, 42, 40) + bar(126, 58, 66) +
		play({ y: 90, opacity: 1 }, rect("c", 112, 86, 96, 130, 16) + rect("b", 148, 94, 24, 4, 2) + title(126, 112, 46) + bar(126, 130, 68) + bar(126, 144, 56) + rect("k", 126, 162, 68, 20, 10))) + rect("edge", 112, 20, 96, 190, 18),

	Modal: page("modal", rect("r", 50, 32, 220, 190, 0) + bar(66, 48, 60) + bar(66, 62, 40)) +
		play({ scale: 0.92, y: 8 }, rect("c", 92, 58, 136, 92, 14) + title(108, 76, 64) + bar(108, 94, 104) + bar(108, 106, 82) + rect("k", 108, 122, 46, 16, 8) + rect("r", 160, 122, 46, 16, 8)),

	Toaster: to({ y: -76, scale: 1.14 }, rect("c", 102, 104, 116, 38, 10) + bar(118, 118, 60)) + to({ y: -38, scale: 1.07 }, rect("c", 93, 114, 134, 38, 10) + bar(109, 128, 70)) +
		rect("c", 85, 124, 150, 40, 10) + circle("k", 105, 144, 8) + check(100.5, 144) + title(122, 134, 58) + bar(122, 148, 84),

	CustomCursor: rect("c", 54, 34, 212, 132, 14) + title(74, 56, 90) + bar(74, 76, 150) + bar(74, 90, 120) +
		to({ x: -66, y: -26 }, circle("k", 206, 122, 30) + text(206, 126, "View", 12, "it")),

	Magnetic: `<rect class="dash" x="96" y="76" width="128" height="48" rx="24"/>` + to({ x: 16, y: -14 }, rect("k", 96, 76, 128, 48, 24) + to({ x: 5, y: -4 }, text(160, 105, "Hover me", 14, "it"))) + to({ x: 20, y: -18 }, cursor(204, 112)),

	Tooltip: rect("r", 118, 108, 84, 34, 10) + bar(140, 122, 40) + play({ y: 8, scale: 0.92 }, rect("k", 100, 58, 120, 34, 9) + path("k", "M154 91h12l-6 7z") + text(160, 79, "Tooltip", 13, "it")),

	TooltipNative: [56, 128, 200].map((x) => rect("r", x, 112, 64, 32, 10) + bar(x + 18, 125, 28)).join("") +
		to({ x: 72 }, rect("k", 52, 64, 72, 32, 9) + path("k", "M82 95h12l-6 7z") + rect("i", 66, 77, 44, 6, 3)),

	ClipboardCopy: rect("c", 74, 74, 172, 52, 14) + text(94, 106, "SAVE20", 18, "tm", "start") +
		to({ opacity: 0, scale: 0.6 }, path("l", "M214 92h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-12a3 3 0 0 1-3-3V95a3 3 0 0 1 3-3zM207 104h-1a3 3 0 0 1-3-3V89a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v1")) +
		to({ opacity: 1, from: 0 }, path("la", "M206 100l7 7 13-15")),

	CountUp: play({ y: 14 }, text(160, 112, "11,500", 56)) + [0, 1, 2, 3, 4, 5, 6].map((i) => play({ y: 10, delay: 0.05 * i }, rect(i === 6 ? "a" : "b", 106 + i * 16, 158 - (6 + i * i * 0.6), 10, 6 + i * i * 0.6, 2))).join(""),

	ThemeToggle: rect("r", 104, 70, 112, 60, 30) + path("l", "M184 100m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M184 86v2M184 112v2M170 100h2M196 100h2M174 90l1.500 1.500M192.500 108.500l1.500 1.500M194 90l-1.500 1.500M175.500 108.500l-1.500 1.500") +
		to({ x: 52 }, circle("k", 134, 100, 24) + path("li", "M141 103a9 9 0 0 1-10-11 9 9 0 1 0 10 11z")),

	QRCode: rect("c", 98, 38, 124, 124, 14) + `<g transform="translate(110 50)">${[[0, 0], [64, 0], [0, 64]].map(([x, y]) => `<rect class="lk" x="${x + 2.5}" y="${y + 2.5}" width="31" height="31" rx="7"/>` + rect("t", x + 12, y + 12, 12, 12, 3)).join("")}${[[44, 2], [44, 18], [52, 10], [44, 34], [2, 44], [18, 44], [34, 44], [52, 44], [68, 44], [84, 44], [44, 60], [60, 60], [76, 52], [92, 60], [52, 76], [68, 76], [84, 76], [44, 92], [60, 92], [92, 92], [76, 84]].map(([x, y]) => rect("t", x, y, 7, 7, 2)).join("")}</g>` +
		to({ y: 108, opacity: 1, from: 0 }, path("la", "M90 46h140")),

	ImageComparison: clip("comparison", 56, 34, 208, 132, 14, rect("c", 56, 34, 208, 132, 14) + `<path class="hairline" d="M72 50h70v40H72zM72 50l70 40M142 50l-70 40"/>` + bar(72, 104, 60) + bar(72, 118, 44) +
		to({ x: -44 }, image("g1", 160, 34, 170, 132, 0) + circle("white", 226, 84, 26))) + to({ x: -44 }, path("lw", "M160 34v132") + circle("white", 160, 100, 14) + path("lb", "M157 95l-5 5 5 5M163 95l5 5-5 5")) + rect("edge", 56, 34, 208, 132, 14),

	ImageHolder: bar(56, 34, 208) + bar(56, 160, 208) + clip("holder", 84, 52, 152, 96, 12, to({ y: 26 }, image("g3", 84, 12, 152, 140, 0) + circle("white soft", 186, 74, 24) + circle("white softer", 144, 106, 34))),

	LightboxGallery: [["g1", 64, 38], ["g2", 130, 38], ["g3", 196, 38], ["g4", 64, 104], ["g2", 196, 104]].map(([g, x, y]) => to({ opacity: 0.25 }, image(g, x, y, 60, 58, 9))).join("") +
		to({ scale: 2.1, y: -33 }, image("g1", 130, 104, 60, 58, 9) + circle("white soft", 168, 126, 9)),

	Slider: clip("slider", 0, 30, 320, 116, 0, to({ x: -128 }, image("g2", -28, 38, 116, 100, 12) + image("g1", 102, 38, 116, 100, 12) + circle("white soft", 178, 78, 20) + image("g3", 232, 38, 116, 100, 12) + image("g4", 362, 38, 116, 100, 12))) +
		circle("b", 146, 164, 3.5) + circle("b", 160, 164, 3.5) + circle("b", 174, 164, 3.5) + to({ x: 14 }, circle("k", 146, 164, 3.5)),

	VideoHolder: clip("loop", 62, 34, 196, 132, 14, image("g2", 62, 34, 196, 132, 0) + to({ x: 74 }, circle("white soft", 124, 100, 32)) + to({ x: -74 }, circle("white softer", 196, 100, 32))) + circle("glass", 236, 144, 13) + path("lw", "M233 140v8M239 140v8"),

	VideoPlayer: rect("k", 58, 32, 204, 136, 14) + to({ scale: 0.8, opacity: 0 }, circle("i dim", 160, 92, 24) + path("i", "M153 81l18 11-18 11z")) +
		rect("i dim", 78, 146, 164, 4, 2) + to({ scaleX: 2.4, origin: "left" }, rect("a", 78, 146, 48, 4, 2)) + to({ x: 67 }, circle("i", 126, 148, 7)),

	Marquee: to({ x: -70 }, text(-20, 92, "Design  Motion  Code  Design  Motion", 44, "t", "start")) + to({ x: 70 }, text(-150, 142, "Branding  Strategy  Branding  Strategy", 44, "outline", "start")),

	Reveal: [0, 1, 2].map((i) => play({ y: 34, delay: i * 0.12 }, rect("c", 48 + i * 78, 58, 68, 84, 12) + image(`g${i + 1}`, 56 + i * 78, 66, 52, 34, 6) + title(56 + i * 78, 110, 34, 6) + bar(56 + i * 78, 124, 46, 5))).join(""),

	ScrollEffect: clip("columns", 56, 0, 208, 200, 0, [["g1", "g4", 0, -34], ["g2", "g3", -30, 26], ["g4", "g1", 14, -52]].map(([a, b, y, shift], i) => to({ y: shift }, image(a, 62 + i * 68, 14 + y, 60, 84, 10) + image(b, 62 + i * 68, 106 + y, 60, 84, 10) + image(a, 62 + i * 68, 198 + y, 60, 84, 10))).join("")),

	SplitText: [["S", 72], ["p", 119], ["l", 163], ["i", 183], ["t", 202]].map(([letter, x], i) => play({ y: 34, delay: i * 0.06 }, text(x + 14, 122, letter, 72, i === 1 ? "ta" : "t", "start"))).join(""),

	TextFit: to({ scaleX: 0.72 }, `<rect class="dash" x="62" y="50" width="196" height="100" rx="12"/>` + path("la", "M62 168h196M68 163l-6 5 6 5M252 163l6 5-6 5")) + to({ scale: 0.72 }, text(160, 124, "Fitted", 68)),

	Form: rect("c", 88, 18, 144, 190, 14) + bar(104, 36, 34) + rect("field", 104, 48, 112, 24, 7) + title(112, 57, 46, 6) + bar(104, 84, 42) + rect("field", 104, 96, 112, 24, 7) + to({ opacity: 1, from: 0 }, rect("focus", 104, 96, 112, 24, 7)) +
		to({ scaleX: 1, opacity: 1, from: 0 }, title(112, 105, 62, 6)) + rect("k", 104, 138, 112, 28, 9) + rect("i", 142, 149, 36, 6, 3),

	MultiStepForm: rect("t", 70, 40, 56, 5, 2.5) + rect("b", 132, 40, 56, 5, 2.5) + rect("b", 194, 40, 56, 5, 2.5) + to({ opacity: 1, from: 0 }, rect("t", 132, 40, 56, 5, 2.5)) +
		play({ x: 40 }, rect("c", 70, 58, 180, 112, 14) + title(86, 76, 70) + rect("field", 86, 96, 148, 24, 7) + rect("r", 86, 134, 50, 20, 10) + rect("k", 184, 134, 50, 20, 10)),

	MultipleSelect: rect("c", 76, 26, 168, 32, 10) + title(92, 39, 60, 6) + path("l", "M222 40l5 5 5-5") +
		play({ y: -8 }, rect("c", 76, 66, 168, 108, 12) + rect("k", 92, 82, 16, 16, 5) + check(95, 90) + title(118, 87, 60, 6) + rect("box", 92, 110, 16, 16, 5) + bar(118, 115, 82) + rect("box", 92, 138, 16, 16, 5) + bar(118, 143, 50)) +
		to({ opacity: 1, from: 0 }, rect("k", 92, 110, 16, 16, 5) + check(95, 118)),

	RangeSlider: rect("r", 56, 103, 208, 6, 3) + to({ scaleX: 0.62, origin: "left" }, rect("t", 98, 103, 116, 6, 3)) + circle("knob", 98, 106, 13) + text(98, 78, "20", 14) + to({ x: -44 }, circle("knob", 214, 106, 13) + text(214, 78, "80", 14)),

	UploadField: `<rect class="dash" x="70" y="38" width="180" height="124" rx="16"/>` + play({ y: -56 }, rect("c", 134, 62, 52, 62, 9) + title(144, 76, 20, 5) + bar(144, 88, 32, 4) + bar(144, 97, 26, 4) + path("la", "M160 116v-8M156 111l4-4 4 4")) + bar(120, 140, 80),

	FilterableList: chips + [["circle", 0, 0], ["square", 1, -1], ["circle", 2, 1], ["triangle", 3, -1], ["square", 4, -1], ["circle", 5, 2], ["triangle", 6, -1], ["circle", 7, 3]].map(([shape, i, target]) => {
		const [x, y] = cellAt(i);
		if (target < 0) return to({ opacity: 0, scale: 0.8 }, cell(x, y, shape, "mid"));
		const [endX, endY] = cellAt(target);
		return to({ x: endX - x, y: endY - y }, cell(x, y, shape, "t"));
	}).join(""),

	FilterableListClassic: chips + ["triangle", "circle", "square", "circle", "square", "triangle", "circle", "square"].map((shape, i) => {
		const [x, y] = cellAt(i);
		const [endX, endY] = cellAt([4, 5, 6, 7, 0, 1, 2, 3][i]);
		return to({ x: endX - x, y: endY - y }, cell(x, y, shape, i < 4 ? "t" : "mid"));
	}).join(""),

	FilterableListGSAP: chips + ["square", "circle", "triangle", "square", "circle", "triangle", "square", "circle"].map((shape, i) => {
		const [x, y] = cellAt(i);
		const [endX, endY] = cellAt([1, 2, 3, 7, 0, 4, 5, 6][i]);
		return to({ x: endX - x, y: endY - y, rotate: 360 }, cell(x, y, shape, i % 3 ? "mid" : "t"));
	}).join(""),

	MapLibreMap: circle("c", 160, 100, 72) + `<g class="hairline">${[26, 52].map((x) => `<ellipse cx="160" cy="100" rx="${x}" ry="72"/>`).join("")}<path d="M160 28v144M88 100h144M98 64h124M98 136h124"/></g>` +
		play({ y: -26 }, path("a", "M186 52a15 15 0 0 1 15 15c0 11-15 25-15 25s-15-14-15-25a15 15 0 0 1 15-15z") + circle("white", 186, 67, 5.5)),

	OpenStreetMap: clip("map", 56, 34, 208, 132, 14, rect("r", 56, 34, 208, 132, 0) + path("street", "M40 122L280 74M104 20l40 170M214 20l-24 170M40 66l90 8M196 150l90 6") + rect("b", 158, 104, 24, 22, 5) + rect("b", 74, 80, 30, 22, 5)) + rect("edge", 56, 34, 208, 132, 14) +
		to({ scale: 2.4, opacity: 0 }, circle("a dim", 168, 90, 14)) + circle("a", 168, 90, 7),

	MatterPhysicsBackground: path("hair", "M48 168h224") + [
		[0, circle("t", 90, 148, 20)], [0.08, `<rect class="mid" x="122" y="132" width="36" height="36" rx="8"/>`], [0.16, path("a", "M190 130l22 38h-44z")], [0.05, `<rect class="r" x="224" y="136" width="32" height="32" rx="7" transform="rotate(-14 240 152)"/>`],
		[0.22, circle("mid", 140, 114, 17)], [0.28, `<rect class="t" x="184" y="92" width="32" height="32" rx="7" transform="rotate(22 200 108)"/>`], [0.34, circle("a", 106, 108, 12)],
	].map(([delay, shape]) => play({ y: -130, delay }, shape)).join(""),

	PongGame: rect("k", 54, 32, 212, 136, 14) + `<path class="li dim" d="M160 44v112" stroke-dasharray="5 7"/>` + to({ y: 26 }, rect("i", 68, 66, 6, 38, 3)) + to({ y: -22 }, rect("i", 246, 98, 6, 38, 3)) + to({ x: -102, y: 22 }, circle("a", 190, 84, 8)),

	TodoApp: rect("c", 70, 30, 180, 140, 14) + [0, 1, 2].map((i) => {
		const y = 50 + i * 38;
		const done = circle("k", 96, y + 8, 9) + check(91.5, y + 8);
		return (i ? circle("box", 96, y + 8, 9) : done) + (i === 1 ? to({ opacity: 1, from: 0 }, done) + to({ opacity: 0.35 }, title(116, y + 4, 84)) : i ? title(116, y + 4, 60) : bar(116, y + 4, 100, 8)) + (i < 2 ? path("hair", `M86 ${y + 28}h148`) : "");
	}).join(""),
};

/** The gradients, once per page. */
export const vignetteDefs = `<svg class="defs" width="0" height="0" aria-hidden="true"><defs>${[["g1", "#ff7d8c", "#7b5cff"], ["g2", "#5a8bff", "#27cdb8"], ["g3", "#ffc46b", "#ff6f91"], ["g4", "#b58bff", "#5a6bff"]]
	.map(([id, from, end]) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${end}"/></linearGradient>`)
	.join("")}</defs></svg>`;

export const vignette = (name) => `<svg class="vignette" viewBox="0 0 320 200" aria-hidden="true">${vignettes[name]}</svg>`;
