export function Footer() {
  return (
    <footer className="bg-pine-950 text-oat-100/80 border-t border-pine-900">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <a href="#top" className="font-display text-lg font-semibold text-oat-50">
            Developer Café
          </a>
          <p className="text-xs sm:text-sm text-oat-100/70">
            Find it. Install it. Learn it. · Formerly Ruby Café · UIC CS 341 project by Rahi Shah
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-6 text-xs sm:text-sm text-oat-100/80"
        >
          <a href="#catalog" className="hover:text-white transition-colors">
            Catalog
          </a>
          <a href="#paths" className="hover:text-white transition-colors">
            Learning Paths
          </a>
          <a href="#experience" className="hover:text-white transition-colors">
            How It Works
          </a>
          <a href="#origin" className="hover:text-white transition-colors">
            Origin & Roadmap
          </a>
        </nav>
      </div>
    </footer>
  );
}
