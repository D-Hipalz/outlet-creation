import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const initialState = {
  outletAdmin: null,
  selectedOutlet: null,
  terminalMapping: null,
  invConfig: null,
  systemAdmin: null
};

export const useSetupStore = create(
  persist(
    (set) => ({
      ...initialState,
      setOutletAdmin: (outletAdmin) =>
        set({
          outletAdmin,
          selectedOutlet: null,
          terminalMapping: null,
          invConfig: null,
          systemAdmin: null
        }),
      setSelectedOutlet: (selectedOutlet) =>
        set({
          selectedOutlet,
          terminalMapping: null,
          invConfig: null,
          systemAdmin: null
        }),
      setTerminalMapping: (terminalMapping) => set({ terminalMapping }),
      setInvConfig: (invConfig) => set({ invConfig }),
      setSystemAdmin: (systemAdmin) => set({ systemAdmin }),
      clear: () => {
        localStorage.removeItem('outlet-inventory-setup');
        set(initialState);
      }
    }),
    {
      name: 'outlet-inventory-setup'
    }
  )
);
