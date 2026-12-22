import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { upgradeHash } from './lib/router';
import './index.css';
import './reference-layout.css';
import './hero-layout.css';
import './constituency-layout.css';
import './chat-layout.css';
import './site-additions.css';

upgradeHash();
createRoot(document.getElementById('root')!).render(<App />);
