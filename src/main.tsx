import {createRoot} from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import {currentLang, isRTL, waitForTranslations} from './i18n'
import {loadModel} from './lib/semanticEmbedding'

// Set document-level language attributes
document.documentElement.lang = currentLang;
document.documentElement.dir = isRTL ? 'rtl' : 'ltr';

// If Arabic, add font-arabic class to body
if (isRTL) {
    document.body.classList.add('font-arabic');
}

// Start loading the NLP embedding model in background (non-blocking).
// The model files are cached in the browser after first download.
loadModel();

// Wait for translations to load, then render
waitForTranslations().then(() => {
    createRoot(document.getElementById("root")!).render(<App/>);
});
