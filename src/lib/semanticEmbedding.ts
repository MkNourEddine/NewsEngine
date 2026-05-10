/**
 * Semantic Embedding Service
 *
 * Wraps the embedding Web Worker into a simple interface for the main thread.
 * The model is loaded once on app startup and cached in the browser.
 * If the device cannot handle the NLP model, an error state is exposed
 * so consumers can display an appropriate unavailability message.
 *
 * Usage:
 *   import { loadModel, isModelReady, waitForModel, encodeHeadline } from './semanticEmbedding';
 *
 *   loadModel();   // call once on app startup
 *   await waitForModel();
 *   const embedding = await encodeHeadline('headline text');
 */

// ─── Worker setup ────────────────────────────────────────────────────────────

let worker: Worker | null = null;
let modelReady = false;
let modelFailed = false;
let modelError: string | null = null;
let modelReadyCallbacks: Array<() => void> = [];
let pendingEncode: { resolve: (embedding: number[]) => void; reject: (error: Error) => void } | null = null;

function initWorker(): void {
    if (worker) return;

    try {
        worker = new Worker(
            new URL('./embeddingWorker.ts', import.meta.url),
            {type: 'module'}
        );

        worker.onmessage = (event: MessageEvent) => {
            const {type} = event.data;

            switch (type) {
                case 'model-ready':
                    modelReady = true;
                    modelReadyCallbacks.forEach((cb) => cb());
                    modelReadyCallbacks = [];
                    break;

                case 'model-progress':
                    // Progress is tracked internally but not exposed to UI
                    break;

                case 'encode-result':
                    if (pendingEncode) {
                        pendingEncode.resolve(event.data.embedding);
                        pendingEncode = null;
                    }
                    break;

                case 'error':
                    if (pendingEncode) {
                        pendingEncode.reject(new Error(event.data.error));
                        pendingEncode = null;
                    } else {
                        // Model loading error
                        modelFailed = true;
                        modelError = event.data.error;
                        console.error('[SemanticEmbedding] Worker error:', event.data.error);
                        // Resolve any waiting callbacks so they can check modelFailed
                        modelReadyCallbacks.forEach((cb) => cb());
                        modelReadyCallbacks = [];
                    }
                    break;
            }
        };

        worker.onerror = (event: ErrorEvent) => {
            modelFailed = true;
            modelError = event.message || 'Web Worker failed to start';
            console.error('[SemanticEmbedding] Worker startup error:', event.message);
            // Resolve any waiting callbacks so they can check modelFailed
            modelReadyCallbacks.forEach((cb) => cb());
            modelReadyCallbacks = [];
        };
    } catch (error) {
        modelFailed = true;
        modelError = error instanceof Error ? error.message : 'Web Workers not supported';
        console.error('[SemanticEmbedding] Cannot create Worker:', error);
    }
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Start downloading / loading the NLP model in the background.
 * Call this once on app startup. The model files are cached in the browser
 * so subsequent visits will load near-instantly.
 */
export function loadModel(): void {
    initWorker();
    if (!worker || modelReady || modelFailed) return;
    worker.postMessage({type: 'load-model'});
}

/**
 * Check if the model is loaded and ready to encode.
 */
export function isModelReady(): boolean {
    return modelReady;
}

/**
 * Check if the model failed to load (device not capable, etc.).
 */
export function hasModelFailed(): boolean {
    return modelFailed;
}

/**
 * Get the error message if the model failed to load.
 */
export function getModelError(): string | null {
    return modelError;
}

/**
 * Returns a Promise that resolves when the model is ready or has failed.
 * Use this to wait before attempting to encode.
 */
export function waitForModel(): Promise<void> {
    if (modelReady || modelFailed) {
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        modelReadyCallbacks.push(resolve);
    });
}

/**
 * Encode a single headline into a 768-dim embedding (runs in the Web Worker).
 * Returns a Promise<number[]>.
 *
 * @throws Error if the model hasn't loaded or has failed.
 */
export function encodeHeadline(headline: string): Promise<number[]> {
    if (modelFailed) {
        return Promise.reject(new Error('Embedding model is not available on this device'));
    }

    if (!modelReady || !worker) {
        return Promise.reject(new Error('Model not loaded yet. Call loadModel() first and wait for waitForModel().'));
    }

    return new Promise((resolve, reject) => {
        pendingEncode = {resolve, reject};
        worker!.postMessage({type: 'encode', headline});
    });
}
