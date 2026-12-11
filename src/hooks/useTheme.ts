import { createContext, useContext } from 'react';
import type { ThemeMode } from '../theme';

export const ThemeCtx = createContext<{ mode: ThemeMode; setMode: (m: ThemeMode) => void }>({ mode: 'light', setMode: () => {} });
export const useTheme = () => useContext(ThemeCtx);
