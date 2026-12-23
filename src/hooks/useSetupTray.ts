import { useCallback, useEffect, useState } from 'react';
import { OperatingSystem } from '../data/catalog';

export interface ToolChecklistState {
  installed: boolean;
  learned: boolean;
  verified: boolean;
}

interface TrayStorageState {
  savedToolIds: string[];
  checklists: Record<string, ToolChecklistState>;
}

const STORAGE_KEY = 'developer_cafe_tray_v1';

const DEFAULT_CHECKLIST: ToolChecklistState = {
  installed: false,
  learned: false,
  verified: false,
};

export function detectOperatingSystem(): OperatingSystem {
  if (typeof navigator === 'undefined') return 'macos';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux') && !ua.includes('android')) return 'linux';
  return 'macos';
}

function loadInitialTray(): TrayStorageState {
  if (typeof window === 'undefined') {
    return { savedToolIds: [], checklists: {} };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { savedToolIds: [], checklists: {} };
    }
    const parsed = JSON.parse(raw) as Partial<TrayStorageState>;
    return {
      savedToolIds: Array.isArray(parsed.savedToolIds) ? parsed.savedToolIds : [],
      checklists: parsed.checklists && typeof parsed.checklists === 'object' ? parsed.checklists : {},
    };
  } catch {
    return { savedToolIds: [], checklists: {} };
  }
}

export function useSetupTray() {
  const [tray, setTray] = useState<TrayStorageState>(loadInitialTray);
  const [selectedOs, setSelectedOs] = useState<OperatingSystem>(detectOperatingSystem);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tray));
    } catch {
      // Ignore storage quota issues in restricted environments
    }
  }, [tray]);

  const isSaved = useCallback(
    (toolId: string) => tray.savedToolIds.includes(toolId),
    [tray.savedToolIds]
  );

  const toggleSaveTool = useCallback((toolId: string) => {
    setTray((prev) => {
      const exists = prev.savedToolIds.includes(toolId);
      const savedToolIds = exists
        ? prev.savedToolIds.filter((id) => id !== toolId)
        : [...prev.savedToolIds, toolId];
      return {
        ...prev,
        savedToolIds,
      };
    });
  }, []);

  const addToolsToTray = useCallback((toolIds: string[]) => {
    setTray((prev) => {
      const merged = Array.from(new Set([...prev.savedToolIds, ...toolIds]));
      return { ...prev, savedToolIds: merged };
    });
  }, []);

  const getChecklist = useCallback(
    (toolId: string): ToolChecklistState => tray.checklists[toolId] ?? DEFAULT_CHECKLIST,
    [tray.checklists]
  );

  const toggleChecklistStep = useCallback(
    (toolId: string, step: keyof ToolChecklistState) => {
      setTray((prev) => {
        const current = prev.checklists[toolId] ?? DEFAULT_CHECKLIST;
        const nextToolState = {
          ...current,
          [step]: !current[step],
        };
        const shouldAutoSave = nextToolState[step] && !prev.savedToolIds.includes(toolId);
        return {
          savedToolIds: shouldAutoSave ? [...prev.savedToolIds, toolId] : prev.savedToolIds,
          checklists: {
            ...prev.checklists,
            [toolId]: nextToolState,
          },
        };
      });
    },
    []
  );

  const clearTray = useCallback(() => {
    setTray({ savedToolIds: [], checklists: {} });
  }, []);

  return {
    savedToolIds: tray.savedToolIds,
    checklists: tray.checklists,
    selectedOs,
    setSelectedOs,
    isSaved,
    toggleSaveTool,
    addToolsToTray,
    getChecklist,
    toggleChecklistStep,
    clearTray,
  };
}
