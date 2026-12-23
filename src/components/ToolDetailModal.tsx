import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Terminal,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { DeveloperTool, OperatingSystem } from '../data/catalog';
import { ToolChecklistState } from '../hooks/useSetupTray';

interface ToolDetailModalProps {
  tool: DeveloperTool | null;
  selectedOs: OperatingSystem;
  onSelectOs: (os: OperatingSystem) => void;
  isSaved: boolean;
  onToggleSave: () => void;
  checklist: ToolChecklistState;
  onToggleStep: (step: keyof ToolChecklistState) => void;
  onClose: () => void;
}

const OS_TABS: { id: OperatingSystem; label: string }[] = [
  { id: 'macos', label: 'macOS' },
  { id: 'windows', label: 'Windows' },
  { id: 'linux', label: 'Linux' },
];

export function ToolDetailModal({
  tool,
  selectedOs,
  onSelectOs,
  isSaved,
  onToggleSave,
  checklist,
  onToggleStep,
  onClose,
}: ToolDetailModalProps) {
  const [copiedType, setCopiedType] = useState<'install' | 'verify' | null>(null);

  useEffect(() => {
    if (!tool) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tool, onClose]);

  if (!tool) return null;

  const osGuide = tool.osGuides[selectedOs];

  const handleCopy = async (text: string, type: 'install' | 'verify') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-pine-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tool-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-oat-50 border border-border-hair rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-oat-50/95 backdrop-blur-xs border-b border-border-hair px-6 py-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              aria-hidden="true"
              className={`w-12 h-12 rounded-xl ${tool.accentBg} text-oat-50 font-display font-semibold text-lg flex items-center justify-center shrink-0`}
            >
              {tool.monogram}
            </div>
            <div className="min-w-0">
              <h2 id="tool-modal-title" className="font-display text-2xl font-semibold text-ink-900">
                {tool.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500 mt-0.5">
                <span>{tool.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Approx. {tool.setupTimeMinutes} min setup</span>
                {tool.originCli && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-pine-800 font-medium">Original Ruby Café CLI Tool</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSave}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                isSaved
                  ? 'bg-pine-900 text-oat-50 border-pine-900'
                  : 'bg-white text-ink-900 border-border-hair hover:bg-sage-50'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-oat-50' : ''}`} />
              <span>{isSaved ? 'Saved in Tray' : 'Save to Tray'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close setup guide"
              className="p-2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-ink-500 hover:text-ink-900 hover:bg-sage-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-8">
          <p className="text-sm sm:text-base text-ink-700 leading-relaxed">{tool.description}</p>

          {/* Official Links Row */}
          <div>
            <h3 className="font-display text-base font-semibold text-ink-900 mb-3">
              Official Resources
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <a
                href={tool.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white border border-border-hair rounded-xl p-4 hover:border-pine-800/40 transition-colors flex flex-col justify-between gap-2"
              >
                <span className="text-xs font-medium text-ink-500">01. Download</span>
                <span className="inline-flex items-center justify-between gap-2 text-sm font-semibold text-pine-900">
                  <span className="truncate">{tool.downloadDisplay}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </span>
              </a>

              <a
                href={tool.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white border border-border-hair rounded-xl p-4 hover:border-pine-800/40 transition-colors flex flex-col justify-between gap-2"
              >
                <span className="text-xs font-medium text-ink-500">02. Documentation</span>
                <span className="inline-flex items-center justify-between gap-2 text-sm font-semibold text-pine-900">
                  <span className="truncate">{tool.docsDisplay}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </span>
              </a>

              <a
                href={tool.tutorialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white border border-border-hair rounded-xl p-4 hover:border-pine-800/40 transition-colors flex flex-col justify-between gap-2"
              >
                <span className="text-xs font-medium text-ink-500">03. Beginner Tutorial</span>
                <span className="inline-flex items-center justify-between gap-2 text-sm font-semibold text-pine-900">
                  <span className="truncate">{tool.tutorialDisplay}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </span>
              </a>
            </div>
          </div>

          {/* Operating-System-Specific Setup Guide */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink-900">
                  Setup Instructions
                </h3>
                <p className="text-xs text-ink-500 mt-0.5">Recommended: {osGuide.method}</p>
              </div>

              <div
                role="group"
                aria-label="Choose operating system guide"
                className="inline-flex items-center p-1 bg-sage-100 border border-border-hair rounded-lg self-start"
              >
                {OS_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectOs(tab.id)}
                    className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      selectedOs === tab.id
                        ? 'bg-white text-pine-900 shadow-xs'
                        : 'text-ink-700 hover:text-pine-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white border border-border-hair rounded-xl p-5 space-y-5">
              {osGuide.command && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-ink-500">Terminal Install Command</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(osGuide.command!, 'install')}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-pine-800 hover:text-pine-950 cursor-pointer"
                    >
                      {copiedType === 'install' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Command</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="bg-pine-950 text-oat-50 font-mono text-xs sm:text-sm p-3.5 rounded-lg overflow-x-auto">
                    <code>{osGuide.command}</code>
                  </pre>
                </div>
              )}

              <ol className="space-y-3">
                {osGuide.steps.map((step, index) => (
                  <li key={index} className="flex items-start gap-3 text-sm text-ink-700">
                    <span className="font-mono text-xs font-medium text-pine-800 bg-sage-100 px-2 py-0.5 rounded mt-0.5 tabular-nums shrink-0">
                      0{index + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>

              {/* Verification Box */}
              <div className="pt-4 border-t border-border-hair">
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-pine-900">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Verify Installation</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(osGuide.verifyCommand, 'verify')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-pine-800 hover:text-pine-950 cursor-pointer"
                  >
                    {copiedType === 'verify' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Verify Command</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-sage-50 border border-border-hair rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <code className="font-mono text-xs sm:text-sm text-ink-900 font-medium">
                    $ {osGuide.verifyCommand}
                  </code>
                  <span className="font-mono text-xs text-ink-500">
                    Expected: {osGuide.expectedOutput}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Personal Progress Checklist */}
          <div>
            <h3 className="font-display text-base font-semibold text-ink-900 mb-3">
              Your Setup Checklist
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { key: 'installed', label: '01. Installed tool' },
                  { key: 'learned', label: '02. Reviewed tutorial' },
                  { key: 'verified', label: '03. Verified in terminal' },
                ] as const
              ).map((item) => {
                const checked = checklist[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onToggleStep(item.key)}
                    aria-pressed={checked}
                    className={`flex items-center gap-2.5 p-3.5 min-h-[44px] rounded-xl border text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      checked
                        ? 'bg-sage-100 border-pine-800 text-pine-950'
                        : 'bg-white border-border-hair text-ink-700 hover:bg-sage-50'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                        checked
                          ? 'bg-pine-900 border-pine-900 text-oat-50'
                          : 'bg-white border-ink-500/40'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Common Setup Watch-outs */}
          {tool.commonPitfalls.length > 0 && (
            <div className="bg-oat-100 border border-border-hair rounded-xl p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink-900 mb-2">
                <AlertCircle className="w-4 h-4 text-roast-500 shrink-0" />
                <span>Common Setup Notes</span>
              </div>
              <ul className="space-y-1.5 text-xs sm:text-sm text-ink-700">
                {tool.commonPitfalls.map((tip, idx) => (
                  <li key={idx} className="leading-relaxed">
                    • {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
