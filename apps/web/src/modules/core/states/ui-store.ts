import { create } from 'zustand';

const SIDEBAR_KEY = 'sprintos-sidebar';

function storedSidebarOpen(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) !== 'closed';
  } catch {
    return true;
  }
}

function persistSidebar(open: boolean): void {
  try {
    localStorage.setItem(SIDEBAR_KEY, open ? 'open' : 'closed');
  } catch {
    // Storage can be blocked; the sidebar state still applies for this session.
  }
}

export interface UiState {
  sidebarOpen: boolean;
  commandPaletteOpen: boolean;
  live: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setLive: (live: boolean) => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  sidebarOpen: storedSidebarOpen(),
  commandPaletteOpen: false,
  live: false,
  setSidebarOpen: open => {
    persistSidebar(open);
    set({ sidebarOpen: open });
  },
  toggleSidebar: () => get().setSidebarOpen(!get().sidebarOpen),
  setCommandPaletteOpen: open => set({ commandPaletteOpen: open }),
  setLive: live => set({ live }),
}));
