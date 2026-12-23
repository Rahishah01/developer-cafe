import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface NavbarProps {
  savedCount: number;
  onOpenTray: () => void;
}

export function Navbar({ savedCount, onOpenTray }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Catalog', href: '#catalog' },
    { label: 'Learning Paths', href: '#paths' },
    { label: 'How It Works', href: '#experience' },
    { label: 'Origin', href: '#origin' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-oat-50/95 backdrop-blur-sm border-b border-border-hair">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          className="font-display text-xl font-semibold tracking-tight text-pine-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pine-900 rounded"
        >
          Developer Café
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-700"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-pine-900 hover:underline underline-offset-4 decoration-pine-700/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pine-900 rounded"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenTray}
            className="px-4 py-2 min-h-[40px] text-sm font-medium text-oat-50 bg-pine-900 rounded-lg hover:bg-pine-800 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine-900"
          >
            Setup Tray{savedCount > 0 ? ` (${savedCount})` : ''}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-ink-900 hover:bg-sage-100 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-border-hair bg-oat-50 px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 px-3 text-sm font-medium text-ink-700 hover:text-pine-900 hover:bg-sage-100 rounded-lg transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
