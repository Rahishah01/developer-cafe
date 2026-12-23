const AUDIENCES = [
  'Students & first-time programmers',
  'Self-taught developers',
  'Hackathon participants',
  'Anyone setting up a new computer',
];

const RUBY_CLI_POINTS = [
  'Search by name or category from the terminal',
  'Four original tools: Python, Ruby, Git, and VS Code',
  'Descriptions, download links, docs, tutorials, and verification commands',
  'Built with Ruby classes, blocks, and dynamic methods',
];

const WEB_PLATFORM_POINTS = [
  'Responsive searchable catalog with instant filtering',
  'Category filters and interactive tool detail guides',
  'Operating-system-specific steps for macOS, Windows, and Linux',
  'Curated beginner learning paths and saved setup checklists',
];

const ROADMAP_STAGES = [
  {
    step: '01.',
    title: 'Build the web MVP',
    description:
      'Create searchable tool cards, category filters, and individual setup detail guides.',
  },
  {
    step: '02.',
    title: 'Improve setup guidance',
    description:
      'Maintain Windows, macOS, and Linux steps while keeping official links and verify commands current.',
  },
  {
    step: '03.',
    title: 'Validate and expand',
    description:
      'Test with students, gather learner feedback, add more tools, and refine personalized checklists.',
  },
];

export function OriginAndRoadmapSection() {
  return (
    <section id="origin" className="py-16 lg:py-20 bg-oat-50">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-16">
        {/* Why & Who It Is For */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-medium text-pine-700">The Idea</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink-900 text-balance">
              Why Developer Café?
            </h2>
            <p className="text-base text-ink-700 leading-relaxed">
              Learning a new programming language or setting up a development environment often
              means visiting half a dozen websites for downloads, installation guides,
              documentation, and tutorials. Beginners rarely know which links to trust or how to
              confirm a tool is installed correctly.
            </p>
            <p className="text-base text-ink-700 leading-relaxed">
              Developer Café brings those verified starting points into one calm, searchable library
              so learners can spend more time building and less time searching.
            </p>
          </div>

          <div className="lg:col-span-6 bg-oat-100 border border-border-hair rounded-xl p-6 sm:p-8 space-y-4">
            <p className="text-xs font-semibold text-roast-500">Who It Is For</p>
            <ul className="space-y-2.5 text-sm sm:text-base text-ink-900">
              {AUDIENCES.map((item) => (
                <li key={item} className="flex items-baseline gap-2.5">
                  <span className="text-pine-800 font-mono text-xs">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="pt-4 border-t border-border-hair">
              <p className="text-sm font-medium text-ink-900">
                A curated resource library, not an automatic software installer.
              </p>
            </div>
          </div>
        </div>

        {/* From Prototype to Platform */}
        <div className="pt-12 border-t border-border-hair">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-medium text-pine-700 mb-1">From Prototype to Platform</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink-900 text-balance">
              From a UIC CS 341 Ruby CLI to a language-neutral web library
            </h2>
            <p className="mt-2 text-sm sm:text-base text-ink-700">
              Originally built as Ruby Café, the CLI prototype proved the catalog and search
              concept before expanding into this responsive website.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-sage-50 border border-border-hair rounded-xl p-6 sm:p-7">
              <p className="text-xs font-semibold text-pine-800 mb-3">Built · Original Ruby CLI</p>
              <ul className="space-y-2.5 text-sm text-ink-700">
                {RUBY_CLI_POINTS.map((point) => (
                  <li key={point} className="leading-relaxed">
                    • {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-border-hair rounded-xl p-6 sm:p-7">
              <p className="text-xs font-semibold text-roast-500 mb-3">
                Platform · Developer Café Web
              </p>
              <ul className="space-y-2.5 text-sm text-ink-700">
                {WEB_PLATFORM_POINTS.map((point) => (
                  <li key={point} className="leading-relaxed">
                    • {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Development Roadmap */}
        <div className="pt-12 border-t border-border-hair">
          <div className="mb-6">
            <p className="text-xs font-medium text-pine-700 mb-1">Project Roadmap</p>
            <h3 className="font-display text-2xl font-semibold tracking-tight text-ink-900">
              How Developer Café continues to grow
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROADMAP_STAGES.map((stage) => (
              <div
                key={stage.step}
                className="bg-white border border-border-hair rounded-xl p-6 space-y-2"
              >
                <span className="font-display text-sm font-semibold text-pine-800 tabular-nums">
                  {stage.step} {stage.title}
                </span>
                <p className="text-sm text-ink-700 leading-relaxed">{stage.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
