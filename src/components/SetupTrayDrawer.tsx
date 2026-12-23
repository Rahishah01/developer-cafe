import { Bookmark, Check, Copy, ExternalLink, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEVELOPER_TOOLS, DeveloperTool, OperatingSystem } from '../data/catalog';
import { ToolChecklistState } from '../hooks/useSetupTray';

interface SetupTrayDrawerProps {
  open: boolean;
  onClose: () => void;
  savedToolIds: string[];
  selectedOs: OperatingSystem;
  getChecklist: (toolId: string) => ToolChecklistState;
  onToggleStep: (toolId: string, step: keyof ToolChecklistState) => void;
  onRemoveTool: (toolId: string) => void;
  onClearTray: () => void;
  onLoadStarterKit: () => void;
  onOpenTool: (tool: DeveloperTool) => void;
}

export function SetupTrayDrawer({
  open,
  onClose,
  savedToolIds,
  selectedOs,
  getChecklist,
  onToggleStep,
  onRemoveTool,
  onClearTray,
  onLoadStarterKit,
  onOpenTool,
}: SetupTrayDrawerProps) {
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toolMap = new Map(DEVELOPER_TOOLS.map((t) => [t.id, t]));
  const savedTools = savedToolIds
    .map((id) => toolMap.get(id))
    .filter((t): t is DeveloperTool => Boolean(t));

  const verifiedCount = savedTools.filter((t) => getChecklist(t.id).verified).length;

  const handleCopyMarkdown = async () => {
    const lines = [
      `# Developer Café Setup Checklist (${selectedOs.toUpperCase()})`,
      '',
      ...savedTools.map((tool) => {
        const state = getChecklist(tool.id);
        const osGuide = tool.osGuides[selectedOs];
        const mark = state.verified ? 'x' : ' ';
        return `- [${mark}] **${tool.name}** — Download: ${tool.downloadUrl} | Verify: \`${osGuide.verifyCommand}\``;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedMarkdown(true);
      window.setTimeout(() => setCopiedMarkdown(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-pine-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-tray-title"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md bg-oat-50 h-full border-l border-border-hair flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-border-hair flex items-center justify-between gap-4 bg-white">
          <div>
            <h2 id="setup-tray-title" className="font-display text-xl font-semibold text-ink-900">
              My Setup Tray
            </h2>
            <p className="text-xs text-ink-500 tabular-nums mt-0.5">
              {savedTools.length === 0
                ? 'Save tools to build a personal setup checklist'
                : `${verifiedCount} of ${savedTools.length} tools verified`}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Setup Tray"
            className="p-2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-ink-500 hover:text-ink-900 hover:bg-sage-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {savedTools.length === 0 ? (
            <div className="bg-white border border-border-hair rounded-xl p-7 text-center space-y-4">
              <div className="w-11 h-11 rounded-full bg-sage-100 text-pine-900 mx-auto flex items-center justify-center">
                <Bookmark className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-ink-900">
                  Your Setup Tray is empty
                </h3>
                <p className="text-sm text-ink-500 mt-1 leading-relaxed">
                  Bookmark individual tools from the catalog or load the four classic Ruby Café
                  essentials to track your setup progress.
                </p>
              </div>
              <button
                type="button"
                onClick={onLoadStarterKit}
                className="w-full px-4 py-2.5 min-h-[44px] bg-pine-900 text-oat-50 text-sm font-medium rounded-lg hover:bg-pine-800 transition-colors cursor-pointer"
              >
                Load Classic Quartet (Py, Rb, Gt, Vs)
              </button>
            </div>
          ) : (
            savedTools.map((tool) => {
              const state = getChecklist(tool.id);
              const osGuide = tool.osGuides[selectedOs];
              return (
                <div
                  key={tool.id}
                  className="bg-white border border-border-hair rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        aria-hidden="true"
                        className={`w-9 h-9 rounded-lg ${tool.accentBg} text-oat-50 font-display font-semibold text-xs flex items-center justify-center shrink-0`}
                      >
                        {tool.monogram}
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenTool(tool);
                          }}
                          className="font-display text-base font-semibold text-ink-900 hover:text-pine-800 hover:underline text-left truncate block cursor-pointer"
                        >
                          {tool.name}
                        </button>
                        <code className="font-mono text-[11px] text-ink-500">
                          {osGuide.verifyCommand}
                        </code>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={tool.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${tool.name} download page`}
                        className="p-2 text-ink-500 hover:text-pine-900 rounded-lg hover:bg-sage-50 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onRemoveTool(tool.id)}
                        aria-label={`Remove ${tool.name} from tray`}
                        className="p-2 text-ink-500 hover:text-red-700 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Mini 3-step checklist */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border-hair">
                    {(
                      [
                        { key: 'installed', label: 'Installed' },
                        { key: 'learned', label: 'Learned' },
                        { key: 'verified', label: 'Verified' },
                      ] as const
                    ).map((step) => {
                      const active = state[step.key];
                      return (
                        <button
                          key={step.key}
                          type="button"
                          onClick={() => onToggleStep(tool.id, step.key)}
                          aria-pressed={active}
                          className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 min-h-[34px] text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            active
                              ? 'bg-sage-100 border-pine-800/40 text-pine-950'
                              : 'bg-oat-50 border-border-hair text-ink-700 hover:bg-sage-50'
                          }`}
                        >
                          {active && <Check className="w-3 h-3 text-pine-800 shrink-0" />}
                          <span>{step.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {savedTools.length > 0 && (
          <div className="px-6 py-4 border-t border-border-hair bg-white flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-pine-900 text-oat-50 text-xs font-medium rounded-lg hover:bg-pine-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedMarkdown ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Checklist Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Markdown Checklist</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClearTray}
              className="px-3.5 py-2.5 min-h-[42px] text-xs font-medium text-ink-700 hover:text-ink-900 border border-border-hair rounded-lg hover:bg-oat-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Clear
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
