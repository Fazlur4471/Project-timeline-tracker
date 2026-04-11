import { create } from "zustand";

type ProjectView = "list" | "kanban" | "timeline";

type UiState = {
  activeView: ProjectView;
  selectedActivityId: string | null;
  setActiveView: (view: ProjectView) => void;
  openActivity: (id: string) => void;
  closeActivity: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  activeView: "list",
  selectedActivityId: null,
  setActiveView: (activeView) => set({ activeView }),
  openActivity: (selectedActivityId) => set({ selectedActivityId }),
  closeActivity: () => set({ selectedActivityId: null })
}));
