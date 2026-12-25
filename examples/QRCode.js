class QRCode extends gia.Component {
	constructor(element) {
		super(element);
		this.options = {
			contents: this.element.getAttribute("data-contents") || "https://example.com",
			typeNumber: parseInt(this.element.getAttribute("data-type-number")) || 4,
			errorCorrectionLevel: this.element.getAttribute("data-error-correction-level") || "L",
		};

		this.setState({
			contents: this.options.contents,
			typeNumber: this.options.typeNumber,
			errorCorrectionLevel: this.options.errorCorrectionLevel,
		});
	}

	async require() {
		// Load the script via our built-in loadScript helper.
		// Note: qrcode-generator assigns `qrcode` directly to the window in most environments.
		await this.loadScript("qrcode-generator-js", "qrcode");
	}

	unmount() {
		clearTimeout(this.retryTimeout);
	}

	renderQRCode() {
		clearTimeout(this.retryTimeout);

		// In some setups, the variable might be in global scope but not explicitly window.qrcode
		const generator = window.qrcode || (typeof qrcode === "undefined" ? null : qrcode);
		if (typeof generator !== "function") {
			// Wait until qrcode is actually defined as a function.
			this.retryTimeout = setTimeout(this.renderQRCode, 100);
			return;
		}

		try {
			const qr = generator(this.state.typeNumber, this.state.errorCorrectionLevel);
			qr.addData(this.state.contents);
			qr.make();
			const svgDoc = new DOMParser().parseFromString(qr.createSvgTag(), "image/svg+xml");
			this.element.replaceChildren(svgDoc.documentElement);
		} catch (error) {
			console.error("Error generating QR code:", error);
			const errorSpan = document.createElement("span");
			errorSpan.className = "error";
			errorSpan.textContent = "Failed to generate QR Code";
			this.element.replaceChildren(errorSpan);
		}
	}

	// Also called after mount, with the state that was set in the constructor
	stateChange(stateChanges) {
		if ("contents" in stateChanges || "typeNumber" in stateChanges || "errorCorrectionLevel" in stateChanges) {
			this.renderQRCode();
		}
	}
}

gia.register(QRCode, { priority: -50 });

/*
========================================
EXPECTED HTML
========================================

<head>
  <!-- Include qrcode-generator library script with data-src for lazy loading and specific ID -->
  <script id="qrcode-generator-js" data-src="https://unpkg.com/qrcode-generator@1.4.4/qrcode.js"></script>
</head>

<body>
  <div data-component="QRCode"
       data-contents="https://github.com/web-padawan/awesome-web-components"
       data-type-number="4"
       data-error-correction-level="L">
  </div>
</body>
*/
