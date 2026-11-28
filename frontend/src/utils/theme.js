const THEMES = {
  blue: {
    primary: '221.2 83.2% 53.3%',
    'primary-foreground': '210 40% 98%',
    ring: '221.2 83.2% 53.3%',
    dark: false,
  },
  green: {
    primary: '142 76% 36%',
    'primary-foreground': '0 0% 100%',
    ring: '142 76% 36%',
    dark: false,
  },
  red: {
    primary: '0 84% 60%',
    'primary-foreground': '0 0% 100%',
    ring: '0 84% 60%',
    dark: false,
  },
  purple: {
    primary: '270 76% 55%',
    'primary-foreground': '0 0% 100%',
    ring: '270 76% 55%',
    dark: false,
  },
  'black-gold': {
    primary: '45 95% 55%',
    'primary-foreground': '0 0% 0%',
    ring: '45 95% 55%',
    dark: true,
  },
  dark: {
    primary: '217.2 91.2% 59.8%',
    'primary-foreground': '222.2 47.4% 11.2%',
    ring: '224.3 76.3% 94.1%',
    dark: true,
  },
};

export function applyTheme(themeId) {
  const theme = THEMES[themeId] || THEMES.blue;
  const root = document.documentElement;

  root.style.setProperty('--primary', theme.primary);
  root.style.setProperty('--primary-foreground', theme['primary-foreground']);
  root.style.setProperty('--ring', theme.ring);

  if (theme.dark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  try {
    localStorage.setItem('stockmaster-theme', themeId);
  } catch {
    /* ignore */
  }
}

export function loadSavedTheme() {
  try {
    const saved = localStorage.getItem('stockmaster-theme');
    if (saved) applyTheme(saved);
  } catch {
    /* ignore */
  }
}