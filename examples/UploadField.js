class UploadField extends gia.Component {
	constructor(element) {
		super(element);

		this.options = {
			addMoreFilesText: '+ Add more files',
			removeFileText: '🗑️',
			wrongTypeText: 'This type of file is not accepted:', // Followed by the names of the files
		};

		this.originalDropzoneLabels = new Map();
	}

	mount() {
		// No keyboard handling: the input itself takes the focus and opens the dialog, and has the label as its name
		this.listen('click', this.handleClick);
		this.listen('dragover', this.handleDragOver);
		this.listen('dragleave', this.handleDragLeave);
		this.listen('drop', this.handleDrop);

		const fileInput = this.element.querySelector('input[type="file"]');
		if (fileInput) {
			this.listen(fileInput, 'change', this.handleFileChange);
			this.listen(fileInput, 'focus', this.handleFocus);
			this.listen(fileInput, 'blur', this.handleBlur);
		}

		const label = this.element.querySelector('.form-dropzone-label');
		if (label) {
			this.originalDropzoneLabels.set(this.element, label.textContent);
		}

		this.formElement = this.element.closest('form');
		if (this.formElement) {
			this.listen(this.formElement, 'reset', this.handleFormReset);
		}
	}

	handleClick(event) {
		const fileInput = this.element.querySelector('input[type="file"]');
		// Only trigger if click wasn't already on the input or a remove button
		if (fileInput && event.target !== fileInput && !event.target.closest('.remove-file-btn') && !event.target.closest('.add-more-files-btn')) {
			fileInput.click();
		}
	}

	handleFocus() {
		this.mutate(() => {
			this.element.classList.add('is-focused');
		});
	}

	handleBlur() {
		this.mutate(() => {
			this.element.classList.remove('is-focused');
		});
	}

	handleFormReset() {
		// Restore initial label
		const label = this.element.querySelector('.form-dropzone-label');
		const originalText = this.originalDropzoneLabels.get(this.element);

		// Remove existing file list
		const existingList = this.element.querySelector('.form-file-list');

		this.mutate(() => {
			if (label && originalText) {
				label.hidden = false;
				label.textContent = originalText;
			}

			if (existingList) {
				existingList.remove();
			}
			this._removeError();
		});
	}

	handleDragOver(event) {
		event.preventDefault();
		const dropzone = event.currentTarget;
		this.mutate(() => {
			dropzone.classList.add('is-dragover');
		});
	}

	handleDragLeave(event) {
		event.preventDefault();
		const dropzone = event.currentTarget;
		// Also sent when the pointer moves onto a child
		if (event.relatedTarget && dropzone.contains(event.relatedTarget)) return;

		this.mutate(() => {
			dropzone.classList.remove('is-dragover');
		});
	}

	handleDrop(event) {
		event.preventDefault();
		const dropzone = event.currentTarget;
		this.mutate(() => {
			dropzone.classList.remove('is-dragover');
		});

		const fileInput = dropzone.querySelector('input[type="file"]');
		if (fileInput) {
			const accepted = [];
			const rejected = [];
			for (const file of event.dataTransfer.files) {
				(this._isAccepted(file, fileInput.accept) ? accepted : rejected).push(file);
			}
			this._addFiles(fileInput, accepted);
			this._showRejected(rejected);
		}
	}

	/** The browser only applies `accept` to its own dialog. The files that are dropped have to be checked here. */
	_isAccepted({ name, type }, accept) {
		const types = accept.toLowerCase().split(',').map((entry) => entry.trim()).filter(Boolean);
		if (types.length === 0) return true;
		return types.some((entry) => {
			if (entry === '*' || entry === '*/*') return true;
			if (entry.startsWith('.')) return name.toLowerCase().endsWith(entry);
			// "image/*" or "image/png"
			return entry.endsWith('/*') ? type.startsWith(entry.slice(0, -1)) : type === entry;
		});
	}

	_showRejected(files) {
		if (files.length === 0) return;
		this.mutate(() => {
			this._removeError();
			const error = document.createElement('p');
			error.className = 'form-file-error';
			error.setAttribute('role', 'alert');
			error.textContent = `${this.options.wrongTypeText} ${files.map(({ name }) => name).join(', ')}`;
			this.element.appendChild(error);
		});
	}

	_removeError() {
		this.element.querySelector('.form-file-error')?.remove();
	}

	_addFiles(fileInput, files) {
		if (!files || files.length === 0) return;

		const dt = new DataTransfer();
		if (fileInput.multiple) {
			for (let i = 0; i < fileInput.files.length; i++) {
				dt.items.add(fileInput.files[i]);
			}
			for (let i = 0; i < files.length; i++) {
				dt.items.add(files[i]);
			}
		} else {
			// Like the browser does it: a new file replaces the old one
			dt.items.add(files[0]);
		}
		fileInput.files = dt.files;
		// Manually dispatch change event so handleFileChange fires
		fileInput.dispatchEvent(new Event('change', { bubbles: true }));
	}

	handleFileChange(event) {
		const fileInput = event.target;
		// With component pattern, this.element is the dropzone
		const dropzone = fileInput.closest('[data-component="UploadField"]') || fileInput.closest('.form-dropzone');
		if (!dropzone) return;

		this.renderFileList(dropzone, fileInput);
	}

	formatFileSize(bytes) {
		if (bytes === 0) return '0 Bytes';
		const k = 1024;
		const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
	}

	renderFileList(dropzone, fileInput) {
		const label = dropzone.querySelector('.form-dropzone-label');

		// Remove existing file list if any
		const existingList = dropzone.querySelector('.form-file-list');

		this.mutate(() => {
			if (existingList) {
				existingList.remove();
			}
			this._removeError();

			if (fileInput.files && fileInput.files.length > 0) {
				if (label) label.hidden = true;

				const fileList = document.createElement('div');
				fileList.className = 'form-file-list';

				for (let i = 0; i < fileInput.files.length; i++) {
					const fileItem = this._createFileItem(fileInput.files[i], dropzone, fileInput);
					fileList.appendChild(fileItem);
				}

				const addMoreBtn = this._createAddMoreButton(fileInput);
				fileList.appendChild(addMoreBtn);

				dropzone.appendChild(fileList);
			} else {
				if (label) {
					label.hidden = false;
					const originalText = this.originalDropzoneLabels.get(dropzone);
					if (originalText) {
						label.textContent = originalText;
					}
				}
			}
		});
	}

	_createAddMoreButton(fileInput) {
		const addMoreBtn = document.createElement('button');
		addMoreBtn.type = 'button';
		addMoreBtn.className = 'add-more-files-btn';
		addMoreBtn.textContent = this.options.addMoreFilesText;

		addMoreBtn.addEventListener('click', (e) => {
			e.preventDefault();
			const tempInput = document.createElement('input');
			tempInput.type = 'file';
			if (fileInput.multiple) tempInput.multiple = true;
			if (fileInput.accept) tempInput.accept = fileInput.accept;

			tempInput.addEventListener('change', () => this._addFiles(fileInput, tempInput.files));

			tempInput.click();
		});

		return addMoreBtn;
	}

	_createFileItem(file, dropzone, fileInput) {
		const fileItem = document.createElement('div');
		fileItem.className = 'form-file-item';

		const fileInfo = document.createElement('div');
		fileInfo.className = 'form-file-info';

		const fileName = document.createElement('strong');
		fileName.textContent = file.name;

		const fileMeta = document.createElement('small');
		fileMeta.textContent = `${file.type || 'Unknown type'} • ${this.formatFileSize(file.size)}`;

		fileInfo.appendChild(fileName);
		fileInfo.appendChild(fileMeta);

		const removeBtn = document.createElement('button');
		removeBtn.type = 'button';
		removeBtn.className = 'remove-file-btn';
		removeBtn.textContent = this.options.removeFileText;
		removeBtn.setAttribute('aria-label', `Remove ${file.name}`);
		removeBtn.setAttribute('title', `Remove ${file.name}`);

		removeBtn.addEventListener('click', (e) => {
			e.stopPropagation();
			e.preventDefault();
			this.removeFile(dropzone, fileInput, file);
		});

		fileItem.appendChild(fileInfo);
		fileItem.appendChild(removeBtn);

		return fileItem;
	}

	removeFile(dropzone, fileInput, fileToRemove) {
		const dt = new DataTransfer();
		if (fileInput.files) {
			for (let i = 0; i < fileInput.files.length; i++) {
				const file = fileInput.files[i];
				if (file !== fileToRemove) {
					dt.items.add(file);
				}
			}
		}
		fileInput.files = dt.files;
		fileInput.dispatchEvent(new Event('change', { bubbles: true }));
	}
}

gia.register(UploadField);
