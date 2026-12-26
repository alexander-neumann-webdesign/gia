/** The order in the navigation and on the overview. */
export default [
	{ name: "Navigation", components: ["Header", "OffCanvasMenu"] },
	{ name: "Accordions & tabs", components: ["Accordion", "Tabs"] },
	{ name: "Overlays", components: ["BottomSheet", "Modal", "Toaster"] },
	{ name: "Mouse", components: ["CustomCursor", "Magnetic", "Tooltip", "TooltipNative"] },
	{ name: "UI elements", components: ["ClipboardCopy", "CountUp", "ThemeToggle", "QRCode"] },
	{ name: "Media", components: ["ImageComparison", "ImageHolder", "LightboxGallery", "Slider", "VideoHolder", "VideoPlayer"] },
	{ name: "Scroll & motion", components: ["Marquee", "Reveal", "ScrollEffect", "SplitText", "TextFit"] },
	{ name: "Forms", components: ["Form", "MultiStepForm", "MultipleSelect", "RangeSlider", "UploadField"] },
	{
		name: "Complex",
		components: ["FilterableList", "FilterableListClassic", "FilterableListGSAP", "MapLibreMap", "OpenStreetMap", "MatterPhysicsBackground", "PongGame", "TodoApp"],
	},
];
