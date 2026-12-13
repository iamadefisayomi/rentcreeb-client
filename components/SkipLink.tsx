"use client"

/**
 * "Skip to main content" for keyboard users (WCAG 2.4.1). Hidden until focused. Pages built on BaseLayout have
 * #main-content; other layouts fall back to their <main>, then their first heading.
 */
export default function SkipLink() {
  return (
    <a
      href="#main-content"
      onClick={(e) => {
        const target = document.getElementById("main-content") ?? document.querySelector("main") ?? document.querySelector("h1");
        if (!target) return;
        e.preventDefault();
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        (target as HTMLElement).focus();
        target.scrollIntoView();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-primary focus:shadow-lg focus:outline focus:outline-2 focus:outline-primary"
    >
      Skip to main content
    </a>
  );
}
