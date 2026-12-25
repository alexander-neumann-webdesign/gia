const marquee = (items) => `<div data-component="Marquee" {{options}}>
	<div class="marquee-track" data-ref="track">
${items.map((item) => `		<div class="marquee-item">${item}</div>`).join("\n")}
	</div>
</div>`;

const islands = marquee(["Norholm", "Little Skerry", "Tangen", "Gull Rock", "Ytre Holme"]);
const images = marquee([1, 6, 4, 7, 12].map((number) => `<img src="../assets/img/gallery-${number}.jpg" alt="" width="300" height="200">`));

export default {
	name: "Marquee",
	description: "Items that pass by without end. It can be dragged and thrown, and at a constant speed the browser animates it without any JavaScript.",
	icon: `<path d="M4 20h88M4 44h88"/><path class="soft" d="M4 20h88v24H4z"/><path d="M4 20h88M4 44h88M12 32h14M36 32h22M68 32h16"/><path class="a" d="M30 54H14m4-4-4 4 4 4"/>`,
	layout: "middle",
	height: 320,
	hint: "Drag it with the mouse.",
	options: {
		speed: { default: 1, min: 0, max: 10, step: 0.25, unit: "px", description: "Distance in a sixtieth of a second, at every refresh rate." },
		direction: { default: "left", choices: ["left", "right"], description: "Where it moves." },
		pauseOnHover: { default: false, description: "Slows down to half the speed while the mouse is on it." },
		reactToMouse: { default: false, description: "The mouse decides about the speed and the direction: the further from the middle, the faster." },
		reactToScroll: { default: false, description: "Speeds up while the page scrolls. Needs Lenis, which this preview uses." },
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
	html: islands,
	after: `<div class="scroll-space"></div>`,
	css: `.marquee-item { font-size: clamp(2.5rem, 9vw, 5rem); font-weight: 800; font-stretch: 125%; line-height: 1.2; }
.marquee-item img { display: block; height: 200px; border-radius: 12px; }
[data-component="Marquee"] { position: sticky; top: calc(50vh - 3.5rem); }
.scroll-space { height: 150vh; }`,
	// Only for reactToScroll
	scripts: `<script src="https://unpkg.com/lenis@1.3.32/dist/lenis.min.js"></script>
<script>if (window.Lenis) window.lenis = new Lenis({ autoRaf: true });</script>`,
};
