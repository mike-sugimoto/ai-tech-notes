# AI Tech Notes

[English](README.md)

LLM を使った開発に関わり始めた若手エンジニアが、LLM の基礎から RAG・MCP・エージェント開発までを順に学び、
社内ナレッジ AI（回答・ドラフト作成・レビュー支援）の構成を理解するための技術ノートです。

[Astro](https://astro.build/) + [Starlight](https://starlight.astro.build/) で構築し、
英語と日本語の 2 言語で GitHub Pages に公開しています。

🌐 公開URL: <https://mike-sugimoto.github.io/ai-tech-notes/>（[English](https://mike-sugimoto.github.io/ai-tech-notes/en/) / [日本語](https://mike-sugimoto.github.io/ai-tech-notes/ja/)）

## 章の一覧

上から順に読む想定で並べています。

| 章 | 学べること |
| --- | --- |
| LLM の基礎 | トークン、コンテキストウィンドウ、モデル選定、生成の制御 |
| RAG 設計 | チャンク分割、検索、リランキング、評価、キャッシュ、エージェントの記憶 |
| MCP 活用 | MCP とは、サーバ構成、トークン消費の抑え方、RAG との使い分け |
| エージェント開発 | 仕様駆動開発、ループエンジニアリング、ハーネス設計、Skills、サブエージェント |
| データソース | File Server / Confluence / Jira / GitHub / SharePoint への接続 |
| データ設計・形式 | Markdown、メタデータ、YAML タグ、バージョン管理と重複対策 |
| アンチパターン | 各章のよくある失敗の索引 |
| コスト・ROI | コスト構造、最適化、システム選定、ROI の測り方 |
| ユースケース（発展） | 回答・ドラフト・レビュー、推奨アーキテクチャ、Microsoft 365 での構成例 |

## 特徴

- 🌐 英語・日本語の 2 言語（言語切替あり）
- 📚 左サイドバーのドキュメント型ナビゲーション
- 🔍 全文検索（Pagefind / Starlight 標準）
- 🌗 ライト / ダークモード切替
- 📊 Mermaid によるダイアグラム（` ```mermaid ` コードブロック）
- 🔗 各ページの末尾に、根拠にした一次情報（公式ドキュメント・仕様・公式ブログ）へのリンク

## ローカルでの起動

```bash
npm install      # 依存関係のインストール（初回のみ）
npm run dev      # 開発サーバー起動 → http://localhost:4321/ai-tech-notes/
```

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバーを起動 |
| `npm run build` | `dist/` に静的サイトをビルド |
| `npm run preview` | ビルド結果をローカルでプレビュー |

## サイト構成（コンテンツ）

記事は `src/content/docs/` 以下の Markdown（`.md` / `.mdx`）です。
英語がデフォルト言語で、内容の正本です。日本語版は英語版と同じファイル構成の翻訳です。

```
src/content/docs/
├── en/                  # 英語（デフォルト）
│   ├── index.mdx        # トップページ
│   ├── llm-basics/      # LLM の基礎
│   ├── rag/             # RAG 設計
│   ├── mcp/             # MCP 活用
│   ├── agents/          # エージェント開発
│   ├── data-sources/    # データソース
│   ├── data-modeling/   # データ設計・形式
│   ├── anti-patterns/   # アンチパターン
│   ├── cost-roi/        # コスト・ROI
│   └── use-cases/       # ユースケース（発展）
└── ja/                  # 日本語（en/ と同じ構成）
```

左サイドバーは `astro.config.mjs` の `sidebar` で定義し、各章のディレクトリを `autogenerate`（自動生成）しています。
章の中の並び順は、各ページのフロントマターの `sidebar.order` で決まります。

## 記事の追加方法

1. 英語版を `src/content/docs/en/<章>/<ページ>.md` に書きます。

   ```markdown
   ---
   title: Page title
   description: Summary (used for search and social previews)
   lastUpdated: 2026-12-21
   sidebar:
     order: 2   # 章内の並び順（小さいほど上）
   ---

   Body text.

   ## References

   - [Official doc title](https://example.com/) — Publisher
   ```

2. 同じパスで `src/content/docs/ja/` に日本語訳を置きます。
3. `npm run build` でビルドが通ることを確認します。

- 図を描くときは ` ```mermaid ` コードブロックを使います（[Mermaid 記法](https://mermaid.js.org/)）。
- サイト内リンクはベースパスと言語を含む絶対パスで、末尾に `/` を付けます
  （英語版は `/ai-tech-notes/en/rag/`、日本語版は `/ai-tech-notes/ja/rag/`）。

章を増やすときは、`en/` と `ja/` の両方にディレクトリを作り、`astro.config.mjs` の `sidebar` に
英語の `label` と日本語の `translations.ja` を持つ項目を追加します。

## GitHub Pages への公開手順

1. リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** に設定
2. `main` ブランチへ push すると [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) が
   自動でビルド・デプロイを実行
3. 数分後、<https://mike-sugimoto.github.io/ai-tech-notes/> に反映

> リポジトリ名を変更した場合は、`astro.config.mjs` の `site` / `base` も合わせて更新してください。

## ライセンス

[MIT](LICENSE)
