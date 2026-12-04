/**
 * Fullscreen state shared by the header button and the exam options menu, so
 * both show the same label and only one listener is attached per instance.
 */
export class FullscreenState {
	supported = $state(false);
	active = $state(false);

	#listening = false;

	init(): void {
		if (this.#listening || typeof document === 'undefined') return;

		this.#listening = true;
		this.supported = Boolean(
			document.fullscreenEnabled && document.documentElement.requestFullscreen
		);
		document.addEventListener('fullscreenchange', this.#sync);
		this.#sync();
	}

	destroy(): void {
		if (!this.#listening) return;

		this.#listening = false;
		document.removeEventListener('fullscreenchange', this.#sync);
	}

	async toggle(): Promise<void> {
		if (!this.supported) return;

		try {
			if (document.fullscreenElement) {
				await document.exitFullscreen();
			} else {
				await document.documentElement.requestFullscreen();
			}
		} catch {
			// Fullscreen can be rejected when the browser or OS  blocks it.
			this.#sync();
		}
	}

	#sync = (): void => {
		this.active = document.fullscreenElement !== null;
	};
}
