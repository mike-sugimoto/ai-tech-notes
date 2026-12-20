// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';

// https://astro.build/config
// Font for Mermaid diagrams. With web fonts (Inter / Noto Sans JP), text width can be measured
// before the font loads and labels get cut off, so only fonts already installed on the device are listed.
const DIAGRAM_FONT =
  "'Segoe UI','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic UI',Meiryo,system-ui,sans-serif";

// Pages that existed before the site became bilingual. Their URLs had no locale prefix
// (e.g. /ai-tech-notes/rag/) and served Japanese content, so they redirect to /ja/.
const LEGACY_JA_PAGES = [
  'agents', 'agents/harness', 'agents/loop-engineering', 'agents/skills', 'agents/spec-driven',
  'agents/subagents',
  'anti-patterns',
  'cost-roi', 'cost-roi/optimization', 'cost-roi/roi', 'cost-roi/system-selection',
  'data-modeling', 'data-modeling/metadata', 'data-modeling/versioning', 'data-modeling/yaml-tags',
  'data-sources', 'data-sources/confluence', 'data-sources/file-server', 'data-sources/github',
  'data-sources/jira', 'data-sources/sharepoint',
  'llm-basics', 'llm-basics/context-window', 'llm-basics/generation-controls', 'llm-basics/models',
  'llm-basics/tokens',
  'mcp', 'mcp/rag-vs-mcp', 'mcp/server-design', 'mcp/token-cost',
  'rag', 'rag/agent-memory', 'rag/chunking', 'rag/context-and-caching', 'rag/evaluation',
  'rag/retrieval',
  'use-cases', 'use-cases/draft-generation', 'use-cases/knowledge-qa',
  'use-cases/m365-copilot-claude-reference', 'use-cases/reference-architectures',
  'use-cases/review-assist',
];

export default defineConfig({
  // GitHub Pages: https://mike-sugimoto.github.io/ai-tech-notes/
  site: 'https://mike-sugimoto.github.io',
  base: '/ai-tech-notes',
  trailingSlash: 'always',
  // Old URLs of moved or merged pages forward to their new location
  redirects: {
    // The site root opens the default (English) locale
    '/': '/ai-tech-notes/en/',
    // Pages merged or moved before the site became bilingual
    '/anti-patterns/mcp-token-waste/': '/ai-tech-notes/ja/mcp/token-cost/',
    '/overview/about/': '/ai-tech-notes/ja/',
    '/overview/architecture/': '/ai-tech-notes/ja/use-cases/reference-architectures/',
    '/mcp/m365-copilot-claude-reference/': '/ai-tech-notes/ja/use-cases/m365-copilot-claude-reference/',
    '/anti-patterns/data-duplication/': '/ai-tech-notes/ja/data-modeling/versioning/',
    // Pre-i18n URLs without a locale prefix
    ...Object.fromEntries(
      LEGACY_JA_PAGES.map((page) => [`/${page}/`, `/ai-tech-notes/ja/${page}/`]),
    ),
  },
  integrations: [
    starlight({
      title: 'AI Tech Notes',
      // Site logo (next to the header title) and favicon
      logo: { src: './src/assets/logo.svg', alt: 'AI Tech Notes' },
      favicon: '/favicon.svg',
      description:
        'Technical notes for junior engineers learning LLM development step by step: LLM basics, RAG, MCP, and agent development.',
      // Bilingual site. English is the default (and the source of truth); Japanese is a translation.
      // Content lives in src/content/docs/en/ and src/content/docs/ja/.
      defaultLocale: 'en',
      locales: {
        en: { label: 'English', lang: 'en' },
        ja: { label: '日本語', lang: 'ja' },
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/mike-sugimoto/ai-tech-notes',
        },
      ],
      customCss: ['./src/styles/custom.css'],
      // No "previous / next" links at the bottom of pages (readers move with the sidebar and TOC)
      pagination: false,
      // Web fonts (Inter + Noto Sans JP for Japanese). The dark-blue color scheme is in custom.css.
      head: [
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'preconnect',
            href: 'https://fonts.gstatic.com',
            crossorigin: true,
          },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'stylesheet',
            href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700&display=swap',
          },
        },
      ],
      // Full-text search (Pagefind) is enabled by default in Starlight.
      // Sidebar labels are English; `translations` gives the Japanese label.
      // `autogenerate` directories are relative to each locale folder.
      sidebar: [
        // The top page (index.mdx) is the first menu item
        { label: 'Introduction', translations: { ja: 'はじめに' }, slug: 'index' },
        {
          label: 'LLM Basics',
          translations: { ja: 'LLM の基礎' },
          items: [{ autogenerate: { directory: 'llm-basics' } }],
        },
        {
          label: 'RAG Design',
          translations: { ja: 'RAG 設計' },
          items: [{ autogenerate: { directory: 'rag' } }],
        },
        {
          label: 'Using MCP',
          translations: { ja: 'MCP 活用' },
          items: [{ autogenerate: { directory: 'mcp' } }],
        },
        {
          label: 'Agent Development',
          translations: { ja: 'エージェント開発' },
          items: [{ autogenerate: { directory: 'agents' } }],
        },
        {
          label: 'Data Sources',
          translations: { ja: 'データソース' },
          items: [{ autogenerate: { directory: 'data-sources' } }],
        },
        {
          label: 'Data Design & Formats',
          translations: { ja: 'データ設計・形式' },
          items: [{ autogenerate: { directory: 'data-modeling' } }],
        },
        // The anti-patterns chapter is a single index page of failures from each chapter, so link it directly
        { label: 'Anti-patterns', translations: { ja: 'アンチパターン' }, slug: 'anti-patterns' },
        {
          label: 'Cost & ROI',
          translations: { ja: 'コスト・ROI' },
          items: [{ autogenerate: { directory: 'cost-roi' } }],
        },
        // Use cases come last: readers study them as concrete examples after the individual topics
        {
          label: 'Use Cases (Advanced)',
          translations: { ja: 'ユースケース（発展）' },
          items: [{ autogenerate: { directory: 'use-cases' } }],
        },
      ],
    }),
    // Put astro-mermaid after Starlight (in Astro 7 it adds diagram conversion to the Sätteri pipeline Starlight sets up)
    mermaid({
      // Systematic, draw.io-like diagrams: no shadows or glow, edges routed at right angles.
      // Diagrams render once (autoTheme off); custom.css switches light/dark colors by overriding
      // the SVG with --dg-* variables. themeVariables here are fallbacks for parts CSS doesn't override.
      autoTheme: false,
      theme: 'base',
      mermaidConfig: {
        fontFamily: DIAGRAM_FONT,
        // ELK layout (@mermaid-js/layout-elk): edges drawn only with horizontal and vertical segments
        layout: 'elk',
        elk: {
          mergeEdges: false,
          nodePlacementStrategy: 'BRANDES_KOEPF',
        },
        themeVariables: {
          fontFamily: DIAGRAM_FONT,
          fontSize: '16px',
          background: '#ffffff',
          // Nodes (draw.io standard blue)
          primaryColor: '#dae8fc',
          mainBkg: '#dae8fc',
          primaryBorderColor: '#6c8ebf',
          primaryTextColor: '#1a1a1a',
          nodeBorder: '#6c8ebf',
          nodeTextColor: '#1a1a1a',
          // Secondary (subgraphs, alternative nodes)
          secondaryColor: '#f5f5f5',
          secondaryBorderColor: '#666666',
          secondaryTextColor: '#1a1a1a',
          tertiaryColor: '#f5f5f5',
          tertiaryBorderColor: '#666666',
          tertiaryTextColor: '#1a1a1a',
          clusterBkg: '#f5f5f5',
          clusterBorder: '#666666',
          // Lines, labels, text
          lineColor: '#333333',
          textColor: '#1a1a1a',
          titleColor: '#1a1a1a',
          edgeLabelBackground: '#ffffff',
          // Generic (ER / sequence, etc.)
          labelBoxBkgColor: '#dae8fc',
          labelBoxBorderColor: '#6c8ebf',
          actorBkg: '#dae8fc',
          actorBorder: '#6c8ebf',
        },
        flowchart: {
          useMaxWidth: true,
          htmlLabels: true,
          // Connect the bend points ELK computes with straight lines (no curves)
          curve: 'linear',
          padding: 12,
          nodeSpacing: 36,
          rankSpacing: 44,
          diagramPadding: 8,
          wrappingWidth: 180,
        },
        er: { useMaxWidth: true },
        sequence: { useMaxWidth: true },
      },
    }),
  ],
});
