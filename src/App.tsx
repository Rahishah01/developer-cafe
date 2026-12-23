/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useRef, useState } from 'react';
import { CatalogSection } from './components/CatalogSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { LearningPathsSection } from './components/LearningPathsSection';
import { Navbar } from './components/Navbar';
import { OriginAndRoadmapSection } from './components/OriginAndRoadmapSection';
import { SetupTrayDrawer } from './components/SetupTrayDrawer';
import { ToolDetailModal } from './components/ToolDetailModal';
import { DeveloperTool } from './data/catalog';
import { useSetupTray } from './hooks/useSetupTray';

export default function App() {
  const {
    savedToolIds,
    selectedOs,
    setSelectedOs,
    isSaved,
    toggleSaveTool,
    addToolsToTray,
    getChecklist,
    toggleChecklistStep,
    clearTray,
  } = useSetupTray();

  const [activeTool, setActiveTool] = useState<DeveloperTool | null>(null);
  const [trayOpen, setTrayOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const handleFocusCatalogSearch = () => {
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 350);
  };

  return (
    <div className="min-h-screen flex flex-col bg-oat-50 text-ink-900">
      <Navbar savedCount={savedToolIds.length} onOpenTray={() => setTrayOpen(true)} />

      <main className="flex-1">
        <HeroSection onFocusCatalogSearch={handleFocusCatalogSearch} />

        <CatalogSection
          searchInputRef={searchInputRef}
          selectedOs={selectedOs}
          onSelectOs={setSelectedOs}
          isSaved={isSaved}
          onToggleSave={toggleSaveTool}
          getChecklist={getChecklist}
          onOpenTool={setActiveTool}
        />

        <LearningPathsSection
          getChecklist={getChecklist}
          onAddPathToTray={addToolsToTray}
          onOpenTool={setActiveTool}
        />

        <OriginAndRoadmapSection />
      </main>

      <Footer />

      <ToolDetailModal
        tool={activeTool}
        selectedOs={selectedOs}
        onSelectOs={setSelectedOs}
        isSaved={activeTool ? isSaved(activeTool.id) : false}
        onToggleSave={() => activeTool && toggleSaveTool(activeTool.id)}
        checklist={activeTool ? getChecklist(activeTool.id) : { installed: false, learned: false, verified: false }}
        onToggleStep={(step) => activeTool && toggleChecklistStep(activeTool.id, step)}
        onClose={() => setActiveTool(null)}
      />

      <SetupTrayDrawer
        open={trayOpen}
        onClose={() => setTrayOpen(false)}
        savedToolIds={savedToolIds}
        selectedOs={selectedOs}
        getChecklist={getChecklist}
        onToggleStep={toggleChecklistStep}
        onRemoveTool={toggleSaveTool}
        onClearTray={clearTray}
        onLoadStarterKit={() => addToolsToTray(['python', 'ruby', 'git', 'vscode'])}
        onOpenTool={setActiveTool}
      />
    </div>
  );
}
