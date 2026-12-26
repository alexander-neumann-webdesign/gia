class ClipboardCopy extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			successDuration: 2000,
			successText: "Copied!",
		};

		this.ref = {
			buttonText: null // looks for data-ref="buttonText", falls back to element.textContent if not found
		};

		this.originalText = "";
		this.copyTimeout = null;

		this.setState({
			status: 'idle' // 'idle', 'copied', 'error'
		});
	}

	mount() {
		this.listen("click", this.handleClick);

		if (this.ref.buttonText) {
			this.originalText = this.ref.buttonText.textContent;
		} else {
			this.originalText = this.element.textContent;
		}
	}

	unmount() {
		if (this.copyTimeout) {
			clearTimeout(this.copyTimeout);
		}
		this.restoreText();
	}

	async handleClick(event) {
		event.preventDefault();

		const textToCopy = this.element.getAttribute("data-copy-text");

		if (!textToCopy) {
			console.warn("ClipboardCopy: No data-copy-text attribute found on the element.");
			return;
		}

		const normalizedText = textToCopy
			.replace(/<br\s*\/?>/gi, "\n")
			.replace(/\r\n/g, "\n")
			.replace(/\r/g, "\n");

		try {
			await navigator.clipboard.writeText(normalizedText);
			this.setState({ status: 'copied' });
		} catch (err) {
			console.error("ClipboardCopy: Failed to copy text: ", err);

			try {
				const textArea = document.createElement("textarea");
				textArea.value = normalizedText;
				textArea.style.position = "fixed";
				textArea.style.left = "-999999px";
				document.body.appendChild(textArea);
				textArea.select();
				const isCopied = document.execCommand("copy");
				document.body.removeChild(textArea);
				if (!isCopied) throw new Error("The browser refused to copy.");
				console.log("ClipboardCopy: Text copied to clipboard (fallback method)");
				this.setState({ status: 'copied' });
			} catch (fallbackErr) {
				console.error("ClipboardCopy: Fallback method also failed: ", fallbackErr);
				this.setState({ status: 'error' });
			}
		}
	}

	/** Changes the text of the button, but none of its other content if it has a buttonText. */
	setText(text) {
		(this.ref.buttonText || this.element).textContent = text;
	}

	showSuccessText() {
		if (!this.options.successText) return;
		this.isTextReplaced = true;
		this.originalLabel = this.element.getAttribute("aria-label");
		this.element.setAttribute("aria-label", this.options.successText);
		this.setText(this.options.successText);
	}

	restoreText() {
		if (!this.isTextReplaced) return;
		this.isTextReplaced = false;
		if (this.originalLabel === null) this.element.removeAttribute("aria-label");
		else this.element.setAttribute("aria-label", this.originalLabel);
		this.setText(this.originalText);
	}

	stateChange(stateChanges) {
		if ('status' in stateChanges) {
			const { status } = stateChanges;

			// Clear existing timeout
			if (this.copyTimeout) {
				clearTimeout(this.copyTimeout);
				this.copyTimeout = null;
			}

			// Apply DOM changes based on status
			if (status === 'copied') {
				this.showSuccessText();

				this.copyTimeout = setTimeout(() => {
					this.setState({ status: 'idle' });
				}, this.options.successDuration);

			} else if (status === 'error') {
				this.copyTimeout = setTimeout(() => {
					this.setState({ status: 'idle' });
				}, this.options.successDuration);

			} else if (status === 'idle') {
				this.restoreText();
			}
		}
	}
}

gia.register(ClipboardCopy);
