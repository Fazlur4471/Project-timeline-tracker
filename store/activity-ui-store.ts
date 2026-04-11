"use client";

import { create } from "zustand";

type ProjectView = "list" | "kanban" | "timeline";

type ActivityUiState = {
  selectedActivityId: string | null;
  drawerOpen: boolean;
  projectView: ProjectView;
  setSelectedActivityId: (activityId: string | null) => void;
  setDrawerOpen: (open: boolean) => void;
  setProjectView: (view: ProjectView) => void;
};

export const useActivityUiStore = create<ActivityUiState>((set) => ({
  selectedActivityId: null,
  drawerOpen: false,
  projectView: "list",
  setSelectedActivityId: (selectedActivityId) => set({ selectedActivityId, drawerOpen: Boolean(selectedActivityId) }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setProjectView: (projectView) => set({ projectView })
}));
