import { ArrowRight, Coffee } from 'lucide-react';
import { useState } from 'react';

interface HeroSectionProps {
  onFocusCatalogSearch: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_developer_cafe_1797310155651.jpg';

const EXPERIENCE_STEPS = [
  {
    num: '01.',
    title: 'Find',
    description: 'Search by tool name, language, or category in one organized menu.',
  },
  {
    num: '02.',
    title: 'Install',
    description: 'Open verified official downloads and OS-specific setup instructions.',
  },
  {
    num: '03.',
    title: 'Learn',
    description: 'Jump directly into official documentation and beginner tutorials.',
  },
  {
    num: '04.',
    title: 'Verify',
    description: 'Run a terminal command to confirm your installation works.',
  },
];

export function HeroSection({ onFocusCatalogSearch }: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="bg-pine-900 text-oat-50">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 pb-14 lg:pt-16 lg:pb-18">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left column: Value proposition */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-xs sm:text-sm font-medium tracking-wide text-roast-200">
                Curated Resource Library · Formerly Ruby Café · UIC CS 341
              </p>

              <h1
                className="font-display font-semibold tracking-tight text-oat-50 text-balance leading-[1.08]"
                style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.75rem)' }}
              >
                Find it. Install it. Learn it.
              </h1>

              <p className="text-base sm:text-lg text-oat-100/90 leading-relaxed max-w-xl">
                One trusted starting point for discovering developer tools, setting them up across
                macOS, Windows, and Linux, and learning how to use them—so you spend more time
                building and less time searching.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href="#catalog"
                  onClick={onFocusCatalogSearch}
                  className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] bg-roast-400 text-pine-950 font-semibold text-sm rounded-lg hover:bg-roast-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-oat-50"
                >
                  <span>Browse the Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <a
                  href="#paths"
                  className="inline-flex items-center px-4 py-3 min-h-[44px] text-sm font-medium text-oat-100 hover:text-white underline underline-offset-4 decoration-oat-100/40 hover:decoration-white transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Learning Paths
                </a>
              </div>
            </div>

            <div className="pt-6 border-t border-oat-100/15 text-xs sm:text-sm text-oat-100/75 flex flex-wrap items-center justify-between gap-3">
              <span>A curated resource library, not an automatic software installer.</span>
              <span className="tabular-nums text-roast-200">12 verified tools · 3 operating systems</span>
            </div>
          </div>

          {/* Right column: Bespoke café workspace photograph */}
          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[300px] rounded-2xl overflow-hidden bg-pine-800 border border-oat-100/15">
              {!imgError ? (
                <img
                  src={HERO_IMAGE}
                  alt="Laptop open to code beside a ceramic espresso cup on a walnut table inside a plant-filled developer café"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-pine-800 to-pine-950 text-oat-100">
                  <Coffee className="w-10 h-10 text-roast-400 mb-3" />
                  <p className="font-display text-lg font-medium">Developer Café</p>
                  <p className="text-sm text-oat-100/75 mt-1">Find it. Install it. Learn it.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full-width 4-step Experience Strip anchored below hero split */}
      <div id="experience" className="bg-oat-50 text-ink-900 border-b border-border-hair">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-pine-700 mb-1">The Experience</p>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-900">
                From discovery to first successful run
              </h2>
            </div>
            <p className="text-sm text-ink-500 max-w-md">
              Every tool card follows the same four-step rhythm so beginners know what to download,
              where to learn, and how to test.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {EXPERIENCE_STEPS.map((step) => (
              <div
                key={step.num}
                className="bg-sage-50 border border-border-hair rounded-xl p-5 flex flex-col gap-1.5"
              >
                <span className="font-display text-sm font-semibold text-pine-800 tabular-nums">
                  {step.num} {step.title}
                </span>
                <p className="text-sm text-ink-700 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
