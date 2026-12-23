import { ArrowRight, Check, Layers, Plus } from 'lucide-react';
import { useState } from 'react';
import { DEVELOPER_TOOLS, DeveloperTool, LEARNING_PATHS } from '../data/catalog';
import { ToolChecklistState } from '../hooks/useSetupTray';

interface LearningPathsSectionProps {
  getChecklist: (toolId: string) => ToolChecklistState;
  onAddPathToTray: (toolIds: string[]) => void;
  onOpenTool: (tool: DeveloperTool) => void;
}

const STUDY_IMAGE = '/src/assets/images/cafe_study_table_1797310155572.jpg';

export function LearningPathsSection({
  getChecklist,
  onAddPathToTray,
  onOpenTool,
}: LearningPathsSectionProps) {
  const [imgError, setImgError] = useState(false);
  const [addedPathId, setAddedPathId] = useState<string | null>(null);

  const toolMap = new Map(DEVELOPER_TOOLS.map((t) => [t.id, t]));

  const handleAddPath = (pathId: string, toolIds: string[]) => {
    onAddPathToTray(toolIds);
    setAddedPathId(pathId);
    window.setTimeout(() => {
      setAddedPathId((current) => (current === pathId ? null : current));
    }, 2000);
  };

  return (
    <section id="paths" className="py-16 lg:py-20 bg-white border-y border-border-hair">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Editorial Split Intro */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch mb-12">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-xs font-medium text-pine-700 mb-1">Curated Beginner Paths</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink-900 text-balance">
              Order a complete setup flight
            </h2>
            <p className="mt-3 text-base text-ink-700 leading-relaxed">
              Not sure where to begin on a new laptop? Pick a curated path tailored to your goal.
              Each path bundles tools in the right order—from editor and version control to your
              first runnable language.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="relative h-56 sm:h-72 lg:h-full min-h-[260px] rounded-2xl overflow-hidden bg-sage-100 border border-border-hair">
              {!imgError ? (
                <img
                  src={STUDY_IMAGE}
                  alt="Students and developers collaborating around a sunlit café oak table with laptops and notebooks"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-sage-100 text-pine-900">
                  <Layers className="w-8 h-8 text-pine-700 mb-2" />
                  <p className="font-display text-base font-medium">Curated Setup Flights</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2x2 Paths Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {LEARNING_PATHS.map((path) => {
            const pathTools = path.toolIds
              .map((id) => toolMap.get(id))
              .filter((t): t is DeveloperTool => Boolean(t));
            const verifiedCount = pathTools.filter((t) => getChecklist(t.id).verified).length;
            const justAdded = addedPathId === path.id;

            return (
              <div
                key={path.id}
                className="bg-oat-50 border border-border-hair rounded-xl p-6 flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-ink-500 mb-2">
                    <span>{path.audience}</span>
                    <span className="tabular-nums font-medium text-pine-800">
                      {path.durationLabel}
                    </span>
                  </div>

                  <h3 className="font-display text-xl font-semibold text-ink-900">{path.title}</h3>
                  <p className="mt-2 text-sm text-ink-700 leading-relaxed">{path.description}</p>

                  {/* Ordered Tool Sequence */}
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {pathTools.map((tool, index) => {
                      const verified = getChecklist(tool.id).verified;
                      return (
                        <div key={tool.id} className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenTool(tool)}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                              verified
                                ? 'bg-sage-100 border-pine-800/40 text-pine-950'
                                : 'bg-white border-border-hair text-ink-900 hover:border-pine-800/40'
                            }`}
                          >
                            <span className="font-mono text-[11px] text-pine-800">
                              {tool.monogram}
                            </span>
                            <span>{tool.name}</span>
                            {verified && <Check className="w-3.5 h-3.5 text-pine-800" />}
                          </button>
                          {index < pathTools.length - 1 && (
                            <ArrowRight
                              aria-hidden="true"
                              className="w-3.5 h-3.5 text-ink-500 shrink-0"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-border-hair flex items-center justify-between gap-4">
                  <span className="text-xs text-ink-500 tabular-nums">
                    {verifiedCount} of {pathTools.length} verified
                  </span>

                  <button
                    type="button"
                    onClick={() => handleAddPath(path.id, path.toolIds)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      justAdded
                        ? 'bg-pine-700 text-oat-50'
                        : 'bg-pine-900 text-oat-50 hover:bg-pine-800'
                    }`}
                  >
                    {justAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Added to Tray</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Path to Tray</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
