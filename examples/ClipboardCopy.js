class ClipboardCopy extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			successDuration: 2000,
			successText: "Copied!",
		};

		this.ref = {
			buttonText: null // The part that shows successText. Without it, that replaces everything in the element.
		};

		this.originalContent = null; // Nodes that successText has replaced
		this.copyTimeout = null;

		this.setState({
			status: 'idle' // 'idle', 'copied', 'error'
		});
	}

	mount() {
		this.listen("click", this.handleClick);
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

	showSuccessText() {
		if (!this.options.successText) return;
		const target = this.ref.buttonText || this.element;
		this.originalContent = [...target.childNodes];
		this.originalLabel = this.element.getAttribute("aria-label");
		this.element.setAttribute("aria-label", this.options.successText);
		target.textContent = this.options.successText;
	}

	restoreText() {
		if (!this.originalContent) return;
		if (this.originalLabel === null) this.element.removeAttribute("aria-label");
		else this.element.setAttribute("aria-label", this.originalLabel);
		// The nodes themselves, with their icons and listeners, not only their text
		(this.ref.buttonText || this.element).replaceChildren(...this.originalContent);
		this.originalContent = null;
	}

	stateChange(stateChanges) {
		if ('status' in stateChanges) {
			const { status } = stateChanges;

			// Clear existing timeout
			if (this.copyTimeout) {
				clearTimeout(this.copyTimeout);
				this.copyTimeout = null;
			}

			// Also if copying fails while the last success is still shown
			this.restoreText();
			if (status === 'copied') this.showSuccessText();

			if (status !== 'idle') {
				this.copyTimeout = setTimeout(() => {
					this.setState({ status: 'idle' });
				}, this.options.successDuration);
			}
		}
	}
}

gia.register(ClipboardCopy);
