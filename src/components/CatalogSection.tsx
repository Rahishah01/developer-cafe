import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { RefObject, useMemo, useState } from 'react';
import {
  CATEGORIES,
  DEVELOPER_TOOLS,
  DeveloperTool,
  OperatingSystem,
  ToolCategory,
} from '../data/catalog';
import { ToolChecklistState } from '../hooks/useSetupTray';

interface CatalogSectionProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
  selectedOs: OperatingSystem;
  onSelectOs: (os: OperatingSystem) => void;
  isSaved: (toolId: string) => boolean;
  onToggleSave: (toolId: string) => void;
  getChecklist: (toolId: string) => ToolChecklistState;
  onOpenTool: (tool: DeveloperTool) => void;
}

const OS_OPTIONS: { id: OperatingSystem; label: string }[] = [
  { id: 'macos', label: 'macOS' },
  { id: 'windows', label: 'Windows' },
  { id: 'linux', label: 'Linux' },
];

export function CatalogSection({
  searchInputRef,
  selectedOs,
  onSelectOs,
  isSaved,
  onToggleSave,
  getChecklist,
  onOpenTool,
}: CatalogSectionProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | ToolCategory>('All');
  const [onlyOriginCli, setOnlyOriginCli] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEVELOPER_TOOLS.filter((tool) => {
      if (onlyOriginCli && !tool.originCli) return false;
      if (activeCategory !== 'All' && tool.category !== activeCategory) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.tagline.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.verifyCommand.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory, onlyOriginCli]);

  const handleCopyVerify = async (toolId: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedId(toolId);
      window.setTimeout(() => {
        setCopiedId((current) => (current === toolId ? null : current));
      }, 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleResetFilters = () => {
    setQuery('');
    setActiveCategory('All');
    setOnlyOriginCli(false);
  };

  return (
    <section id="catalog" className="py-14 lg:py-18 bg-oat-50">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Section Header + OS Selector */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-medium text-pine-700 mb-1">Curated Tool Menu</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink-900 text-balance">
              Searchable Developer Catalog
            </h2>
            <p className="mt-2 text-base text-ink-700 max-w-2xl">
              Browse official downloads, documentation, beginner tutorials, and terminal
              verification commands tailored to your operating system.
            </p>
          </div>

          {/* OS Segmented Control */}
          <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
            <span className="text-xs font-medium text-ink-500">Target Operating System</span>
            <div
              role="group"
              aria-label="Select operating system"
              className="inline-flex items-center p-1 bg-sage-100 border border-border-hair rounded-lg"
            >
              {OS_OPTIONS.map((os) => (
                <button
                  key={os.id}
                  type="button"
                  onClick={() => onSelectOs(os.id)}
                  className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedOs === os.id
                      ? 'bg-white text-pine-900 shadow-xs'
                      : 'text-ink-700 hover:text-pine-900'
                  }`}
                >
                  {os.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white border border-border-hair rounded-xl p-4 sm:p-5 mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-ink-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by tool name, category, or command (e.g., Python, Git, psql)..."
                aria-label="Search developer tools"
                className="w-full pl-10 pr-10 py-2.5 min-h-[44px] bg-oat-50 border border-border-hair rounded-lg text-sm text-ink-900 placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-pine-800/30 focus:border-pine-800 transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-ink-500 hover:text-ink-900 rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setOnlyOriginCli((prev) => !prev)}
              aria-pressed={onlyOriginCli}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlyOriginCli
                  ? 'bg-pine-900 text-oat-50 border-pine-900'
                  : 'bg-oat-50 text-ink-700 border-border-hair hover:bg-sage-50 hover:text-pine-900'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Original Ruby CLI (4)</span>
            </button>
          </div>

          {/* Category Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-pine-900 text-oat-50'
                      : 'bg-sage-50 text-ink-700 hover:bg-sage-100 hover:text-pine-900'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Result Count */}
        <div className="flex items-center justify-between mb-5 text-xs sm:text-sm text-ink-500">
          <span className="tabular-nums">
            Showing {filteredTools.length} of {DEVELOPER_TOOLS.length} curated tools
          </span>
          {(query || activeCategory !== 'All' || onlyOriginCli) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-pine-800 font-medium hover:underline underline-offset-4 cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Catalog Grid */}
        {filteredTools.length === 0 ? (
          <div className="bg-white border border-border-hair rounded-xl p-10 text-center">
            <p className="font-display text-xl font-semibold text-ink-900">
              No matching tools found
            </p>
            <p className="text-sm text-ink-500 mt-2 max-w-md mx-auto">
              Try searching for a language like Python or Ruby, or clear your active category
              filter.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-5 px-4 py-2.5 min-h-[44px] bg-pine-900 text-oat-50 text-sm font-medium rounded-lg hover:bg-pine-800 transition-colors cursor-pointer"
            >
              Show All Tools
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTools.map((tool) => {
              const saved = isSaved(tool.id);
              const checklist = getChecklist(tool.id);
              const osGuide = tool.osGuides[selectedOs];
              const isCopied = copiedId === tool.id;

              return (
                <article
                  key={tool.id}
                  className="bg-white border border-border-hair rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-pine-700/40 transition-colors"
                >
                  <div>
                    {/* Card Header: Monogram + Name + Clean Unboxed Metadata */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          aria-hidden="true"
                          className={`w-11 h-11 rounded-lg ${tool.accentBg} text-oat-50 font-display font-semibold text-base flex items-center justify-center shrink-0`}
                        >
                          {tool.monogram}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-semibold text-ink-900 truncate">
                            {tool.name}
                          </h3>
                          <div className="flex items-center gap-1.5 text-xs text-ink-500 truncate">
                            <span>{tool.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{tool.setupTimeMinutes} min</span>
                            {tool.originCli && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-pine-800 font-medium">CLI Origin</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleSave(tool.id)}
                        aria-label={saved ? `Remove ${tool.name} from Setup Tray` : `Save ${tool.name} to Setup Tray`}
                        aria-pressed={saved}
                        className={`p-2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${
                          saved
                            ? 'bg-sage-100 border-pine-800/30 text-pine-900'
                            : 'bg-oat-50 border-border-hair text-ink-500 hover:text-pine-900'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${saved ? 'fill-pine-900' : ''}`} />
                      </button>
                    </div>

                    <p className="text-sm text-ink-700 leading-relaxed mb-4">{tool.tagline}</p>

                    {/* 2x2 Quick Reference Grid matching PDF Page 2 Example Catalog Entry */}
                    <div className="border-t border-border-hair pt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                      <div className="min-w-0">
                        <span className="block text-ink-500 font-medium mb-0.5">Download</span>
                        <a
                          href={tool.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-pine-800 hover:underline font-medium max-w-full"
                        >
                          <span className="truncate">{tool.downloadDisplay}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>

                      <div className="min-w-0">
                        <span className="block text-ink-500 font-medium mb-0.5">Docs</span>
                        <a
                          href={tool.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-pine-800 hover:underline font-medium max-w-full"
                        >
                          <span className="truncate">{tool.docsDisplay}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>

                      <div className="min-w-0">
                        <span className="block text-ink-500 font-medium mb-0.5">Tutorial</span>
                        <a
                          href={tool.tutorialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-pine-800 hover:underline font-medium max-w-full"
                        >
                          <span className="truncate">{tool.tutorialDisplay}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>

                      <div className="min-w-0">
                        <span className="block text-ink-500 font-medium mb-0.5">Verify</span>
                        <button
                          type="button"
                          onClick={() => handleCopyVerify(tool.id, osGuide.verifyCommand)}
                          title="Copy verification command"
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-900 bg-sage-50 hover:bg-sage-100 border border-border-hair px-2 py-0.5 rounded max-w-full cursor-pointer transition-colors"
                        >
                          <span className="truncate">{osGuide.verifyCommand}</span>
                          {isCopied ? (
                            <Check className="w-3 h-3 text-pine-800 shrink-0" />
                          ) : (
                            <Copy className="w-3 h-3 text-ink-500 shrink-0" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-3 border-t border-border-hair flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenTool(tool)}
                      className="flex-1 px-4 py-2 min-h-[40px] bg-pine-900 text-oat-50 text-xs font-medium rounded-lg hover:bg-pine-800 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Open Setup Guide
                    </button>

                    {checklist.verified ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-pine-800 whitespace-nowrap shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        <span>Verified</span>
                      </span>
                    ) : (
                      <span className="text-xs text-ink-500 whitespace-nowrap shrink-0">
                        {selectedOs === 'macos' ? 'macOS' : selectedOs === 'windows' ? 'Windows' : 'Linux'} guide
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
