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

  // Profile metadata shown inside the Glass Neofetch hero card.
  neofetch: {
    role: 'Backend & AI Architect',
    host: 'IIT Madras · JNEC MGM University',
    location: 'India',
    languages: 'Python, Java, JavaScript, C++',
    about:
      "I'm pursuing a BS in Data Science and Applications at IIT Madras alongside a B.Tech in Computer Science and Engineering at JNEC, MGM University. I enjoy building functional products, experimenting with new technologies, and solving problems through code.",
    contact: [
      { label: 'GitHub', value: 'github.com/sarveshghodke-7' },
      { label: 'Website', value: 'sarveshghodke.vercel.app' },
      { label: 'LinkedIn', value: 'linkedin.com/in/sarvesh-ghodke' },
      { label: 'Email', value: 'sarvesh07ghodke@gmail.com' },
    ],
  },

  // Pin exact repository names here to force their order in the 6 featured project cards.
  pinnedRepos: [],

  // Optional per-repo display overrides (title, tag, description, topics).
  // Any omitted fields automatically fall back to live GitHub API data.
  repoMeta: {},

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
      sub: '/in/sarvesh-ghodke',
      url: 'https://www.linkedin.com/in/sarvesh-ghodke/',
      accent: 'violet',
    },
    {
      id: 'portfolio',
      label: 'PORTFOLIO',
      sub: 'sarveshghodke.vercel.app',
      url: 'https://sarveshghodke.vercel.app',
      accent: 'amber',
    },
    {
      id: 'email',
      label: 'EMAIL',
      sub: 'sarvesh07ghodke@gmail.com',
      url: 'mailto:sarvesh07ghodke@gmail.com',
      accent: 'cyan',
    },
  ],

  // Personal tech stack matrix rendered in assets/tech-stack.svg
  techStack: [
    {
      code: '01',
      title: 'Programming Languages',
      subtitle: 'CORE SYNTAX · SYSTEMS LOGIC · SMART CONTRACTS',
      accent: 'amber',
      items: [
        { tag: 'PY', name: 'Python' },
        { tag: 'JV', name: 'Java' },
        { tag: 'SOL', name: 'Solidity' },
        { tag: 'C++', name: 'C++' },
        { tag: 'C', name: 'C' },
        { tag: 'DA', name: 'Dart' },
        { tag: 'TS', name: 'TypeScript' },
        { tag: 'SH', name: 'Bash' },
      ],
    },
    {
      code: '02',
      title: 'Web & Mobile Frameworks',
      subtitle: 'SCALABLE CLIENTS · MOBILE APPS · BACKEND APIS',
      accent: 'cyan',
      items: [
        { tag: 'NX', name: 'Next.js 14' },
        { tag: 'RC', name: 'React 18' },
        { tag: 'FL', name: 'Flutter' },
        { tag: 'FA', name: 'FastAPI' },
        { tag: 'ND', name: 'Node.js' },
        { tag: 'FK', name: 'Flask' },
        { tag: 'TW', name: 'Tailwind CSS' },
      ],
    },
    {
      code: '03',
      title: 'AI, Computer Vision & Data',
      subtitle: 'INFERENCE · NEURAL NETS · OCR · ANALYTICS',
      accent: 'violet',
      items: [
        { tag: 'Y8', name: 'YOLOv8' },
        { tag: 'CV', name: 'OpenCV' },
        { tag: 'GM', name: 'Gemini AI' },
        { tag: 'LG', name: 'LangGraph' },
        { tag: 'OC', name: 'PyMuPDF' },
        { tag: 'SP', name: 'spaCy' },
        { tag: 'PD', name: 'NumPy/Pandas' },
      ],
    },
    {
      code: '04',
      title: 'Databases, Web3 & Cloud',
      subtitle: 'LEDGERS · RELATIONAL SCHEMAS · VECTOR STORES',
      accent: 'emerald',
      items: [
        { tag: 'MST', name: 'MST Chain' },
        { tag: 'PG', name: 'PostgreSQL' },
        { tag: 'MY', name: 'MySQL' },
        { tag: 'SL', name: 'SQLite' },
        { tag: 'FB', name: 'Firebase' },
        { tag: 'CR', name: 'ChromaDB' },
      ],
    },
    {
      code: '05',
      title: 'Tools, Security & Workflow',
      subtitle: 'APPSEC TOOLING · DEVOPS · VERSION CONTROL',
      accent: 'amber',
      items: [
        { tag: 'GT', name: 'Git & GitHub' },
        { tag: 'LX', name: 'Linux Debian' },
        { tag: 'BP', name: 'Burp Suite' },
        { tag: 'NM', name: 'Nmap' },
        { tag: 'MP', name: 'OWASP ZAP' },
        { tag: 'IDE', name: 'VS Code' },
      ],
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
  Dart: '#00b4ab',
  Solidity: '#aa6746',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Shell: '#89e051',
  Dockerfile: '#384d54',
  Jupyter: '#da5b0b',
  'Jupyter Notebook': '#da5b0b',
};
