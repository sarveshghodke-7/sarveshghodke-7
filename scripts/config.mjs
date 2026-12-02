/**
 * SG-07 Profile Configuration.
 * Edit values here to customize branding, capability pillars, pinned repos, or social links.
 */
export const CONFIG = {
  username: (process.env.GITHUB_USERNAME || 'sarveshghodke-7').replace(/[^a-zA-Z0-9-]/g, ''),
  brandTag: 'SG-07 // TELEMETRY',
  terminalHost: 'sarvesh@iitm',
  headline: 'Sarvesh Ghodke',
  roleLine: 'BACKEND ARCHITECT · CSE + DATA SCIENCE @ IIT MADRAS',
  focusLine: 'ERP Systems · AI Tooling · Production APIs',
  locationFallback: 'IIT MADRAS · INDIA',

  // Pin exact repository names here to force their order in the 6 featured project cards.
  pinnedRepos: [],

  // Capability pillars shown in the Stack & Architecture panel (right side of stack.svg).
  pillars: [
    {
      code: '01',
      title: 'BACKEND & APIS',
      detail: 'Node.js · Python · REST · Auth · Queues',
      level: 0.92,
      accent: 'cyan',
    },
    {
      code: '02',
      title: 'AI & DATA SCIENCE',
      detail: 'LLM Workflows · RAG · Applied ML Pipelines',
      level: 0.86,
      accent: 'violet',
    },
    {
      code: '03',
      title: 'ERP & REAL-WORLD APPS',
      detail: 'TypeScript · Relational DBs · Automation',
      level: 0.88,
      accent: 'amber',
    },
  ],

  // Social links rendered in README.md — update placeholders when ready.
  socials: [
    {
      id: 'github',
      label: 'GITHUB',
      sub: '@sarveshghodke-7',
      url: 'https://github.com/sarveshghodke-7',
      accent: 'cyan',
    },
    {
      id: 'linkedin',
      label: 'LINKEDIN',
      sub: 'Connect [Placeholder]',
      url: 'https://www.linkedin.com/in/YOUR-LINKEDIN-HANDLE',
      accent: 'violet',
    },
    {
      id: 'portfolio',
      label: 'PORTFOLIO',
      sub: 'Website [Placeholder]',
      url: 'https://your-portfolio.example.com',
      accent: 'amber',
    },
    {
      id: 'email',
      label: 'EMAIL',
      sub: 'Contact [Placeholder]',
      url: 'mailto:your.email@example.com',
      accent: 'cyan',
    },
  ],
};

export const THEME = {
  bg: '#070a0f',
  panel: '#0b1018',
  panelAlt: '#0f1622',
  border: '#1c2636',
  borderHi: '#2a384f',
  ink: '#f1f5f9',
  dim: '#94a3b8',
  mute: '#64748b',
  faint: '#3e4c63',

  cyan: '#22d3ee',
  cyanSoft: 'rgba(34,211,238,0.12)',
  cyanGlow: 'rgba(34,211,238,0.35)',

  amber: '#f59e0b',
  amberBright: '#fbbf24',
  amberSoft: 'rgba(245,158,11,0.12)',

  violet: '#a78bfa',
  violetSoft: 'rgba(167,139,250,0.12)',

  emerald: '#34d399',
  gridEmpty: '#131b27',

  mono: "'SFMono-Regular', ui-monospace, 'JetBrains Mono', Menlo, Consolas, 'DejaVu Sans Mono', monospace",
  sans: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
};

export const LANG_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Python: '#3572a5',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Jupyter: '#da5b0b',
  'Jupyter Notebook': '#da5b0b',
};
