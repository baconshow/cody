import { createRoot } from 'react-dom/client';
import App from './App';
import en from './content/en';
import pt from './content/pt';
import './styles.css';

// A língua vem do <html lang> de cada página (index.html em inglês, pt.html em português).
const c = document.documentElement.lang.toLowerCase().startsWith('pt') ? pt : en;
createRoot(document.getElementById('root')!).render(<App c={c} />);
