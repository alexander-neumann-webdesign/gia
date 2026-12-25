/** The order in the navigation and on the overview. `at` is the centre of the island on the chart. */
export default [
	{ name: "Navigation & layout", at: [175, 140], components: ["Header", "OffCanvasMenu"] },
	{ name: "Accordions & tabs", at: [150, 330], components: ["Accordion", "Tabs"] },
	{ name: "Overlays & notifications", at: [440, 160], components: ["BottomSheet", "Modal", "Toaster"] },
	{ name: "Mouse & interaction", at: [415, 385], components: ["CustomCursor", "Magnetic", "Tooltip", "TooltipNative"] },
	{ name: "UI elements", at: [705, 150], components: ["ClipboardCopy", "CountUp", "ThemeToggle", "QRCode"] },
	{ name: "Media & galleries", at: [690, 395], components: ["ImageComparison", "ImageHolder", "LightboxGallery", "Slider", "VideoHolder", "VideoPlayer"] },
	{ name: "Scroll & visual effects", at: [985, 145], components: ["Marquee", "Reveal", "ScrollEffect", "SplitText", "TextFit"] },
	{ name: "Forms & selection", at: [180, 535], components: ["Form", "MultiStepForm", "MultipleSelect", "RangeSlider", "UploadField"] },
	{
		name: "Complex interactivity",
		at: [1010, 445],
		components: ["FilterableList", "FilterableListClassic", "FilterableListGSAP", "MapLibreMap", "OpenStreetMap", "MatterPhysicsBackground", "PongGame", "TodoApp"],
	},
];
