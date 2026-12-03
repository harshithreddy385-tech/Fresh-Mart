import { createContext, useContext, useEffect, useState } from 'react';
import { THEME_PRESETS } from '../config/theme';

const ThemeContext = createContext(null);

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function ThemeProvider({ children }) {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('fm_dark_mode');
    return saved ? saved === 'true' : false;
  });

  const [primaryColor, setPrimaryColor] = useState(() => {
    return localStorage.getItem('fm_primary_color') || THEME_PRESETS[0].primary;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('fm_dark_mode', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    const root = document.documentElement;
    const preset = THEME_PRESETS.find((p) => p.primary.toLowerCase() === primaryColor.toLowerCase());
    root.style.setProperty('--brand-primary', primaryColor);
    root.style.setProperty('--brand-primary-hover', preset?.hover || primaryColor);
    root.style.setProperty('--brand-primary-soft', hexToRgba(primaryColor, 0.14));
    localStorage.setItem('fm_primary_color', primaryColor);
  }, [primaryColor]);

  return (
    <ThemeContext.Provider
      value={{
        darkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        primaryColor,
        setPrimaryColor,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
