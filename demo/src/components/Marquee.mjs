const marquee = (items) => `<div data-component="Marquee" {{options}}>
	<div class="marquee-track" data-ref="track">
${items.map((item) => `		<div class="marquee-item">${item}</div>`).join("\n")}
	</div>
</div>`;

const words = marquee(["Design", "Development", "Motion", "Branding", "Strategy"]);
const images = marquee([1, 2, 3, 6, 5, 8].map((number) => `<img src="../assets/img/art-${number}.svg" alt="" width="300" height="200">`));

export default {
	name: "Marquee",
	description: "Items that pass by without end. It can be dragged and thrown, and at a constant speed the browser animates it without any JavaScript.",
	keywords: "ticker logos logo wall infinite loop running text scroll direction",
	notes: [
		"JavaScript only takes over while a drag, hover, scroll or mouse movement changes the speed.",
		"If the visitor prefers reduced motion, it stands still. It can be dragged, and with `reactToScroll` it moves along while the page scrolls.",
	],
	layout: "middle",
	height: 320,
	hint: "Drag it with the mouse.",
	options: {
		speed: { default: 1, min: 0, max: 10, step: 0.25, unit: "px", description: "Distance in a sixtieth of a second, at every refresh rate." },
		direction: { default: "left", choices: ["left", "right"], description: "Where it moves." },
		pauseOnHover: { default: false, description: "Slows down to half the speed while the mouse is on it." },
		reactToMouse: { default: false, description: "The mouse decides about the speed and the direction: the further from the middle, the faster." },
		reactToScroll: { default: false, description: "Speeds up while the page scrolls, and turns around when it scrolls up." },
	},
	styles: {
		"--marquee-gap": { default: 3, min: 0, max: 10, step: 0.25, unit: "rem", description: "Space between the items." },
		"--marquee-fade": { default: 10, min: 0, max: 50, step: 1, unit: "%", description: "How much of each side fades out." },
	},
	presets: [
		{ name: "Text", options: {} },
		{ name: "Images", options: { speed: 1.5, direction: "right", pauseOnHover: true }, styles: { "--marquee-gap": 1 }, html: images },
		{ name: "Follows the mouse", options: { reactToMouse: true, speed: 4 } },
		{ name: "Follows the page", options: { reactToScroll: true } },
	],
	html: words,
	after: `<div class="scroll-space"></div>`,
	css: `.marquee-item { font-size: clamp(2.5rem, 9vw, 5rem); font-weight: 450; line-height: 1.2; letter-spacing: -0.055em; }
.marquee-item img { display: block; height: 200px; border-radius: 16px; }
[data-component="Marquee"] { position: sticky; top: calc(50vh - 3.5rem); }
.scroll-space { height: 150vh; }`,
};
