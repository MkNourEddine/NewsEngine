// Web Worker — loads the NLP model and encodes headlines in a background thread.
// This runs off the main thread so the UI never freezes.

import {pipeline, type FeatureExtractionPipeline} from '@huggingface/transformers';

let extractor: FeatureExtractionPipeline | null = null;
let loading = false;

/**
 * Load the sentence-transformers model (ONNX, fp32).
 * The model files are downloaded once and cached in the browser.
 */
async function loadModel(progressCallback: (progress: unknown) => void): Promise<void> {
    if (extractor) return;
    if (loading) return;

    loading = true;

    try {
        extractor = await pipeline(
            'feature-extraction',
            'sentence-transformers/paraphrase-multilingual-mpnet-base-v2',
            {
                dtype: 'fp32',
                progress_callback: progressCallback,
            }
        );

        self.postMessage({type: 'model-ready'});
    } catch (error) {
        self.postMessage({type: 'error', error: error instanceof Error ? error.message : String(error)});
    } finally {
        loading = false;
    }
}

/**
 * Encode a single headline into a 768-dim L2-normalized embedding.
 * Returns a plain number[] that can be sent directly to the API.
 */
async function encode(headline: string): Promise<number[]> {
    if (!extractor) {
        throw new Error('Model not loaded yet');
    }

    const output = await extractor(headline, {
        pooling: 'mean',
        normalize: true,
    });

    // output.data is a Float32Array of length 768
    return Array.from(output.data as Float32Array);
}

// ─── Message handler ────────────────────────────────────────────────────────

self.onmessage = async (event: MessageEvent) => {
    const {type, headline} = event.data;

    switch (type) {
        case 'load-model': {
            await loadModel((progress) => {
                self.postMessage({type: 'model-progress', progress});
            });
            break;
        }

        case 'encode': {
            try {
                const embedding = await encode(headline);
                self.postMessage({type: 'encode-result', embedding});
            } catch (error) {
                self.postMessage({type: 'error', error: error instanceof Error ? error.message : String(error)});
            }
            break;
        }

        default:
            self.postMessage({type: 'error', error: `Unknown message type: ${type}`});
    }
};
