import '@fontsource/oswald/500.css';
import '@fontsource/oswald/600.css';
import '@fontsource/oswald/700.css';
import '@fontsource/mountains-of-christmas/700.css';
import './styles/base.css';
import './styles/lobby.css';
import './styles/booth.css';
import './styles/theme-christmas.css';

import { applyTheme, resolveTheme } from './themes';
import { createBooth } from './ui/booth';
import { createLobby } from './ui/lobby';

const theme = resolveTheme();
applyTheme(theme);

const booth = createBooth(theme);
createLobby(theme, { onEnter: () => booth.open() });
