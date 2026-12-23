# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## 概要
タスク管理カンバン。タスクの追加・編集・削除・一覧表示とステータス管理（Todo / In Progress / Done）ができる。
Next.js + Supabaseで構築し、Vercelにデプロイする。

## 技術スタック
- Next.js（App Router）
- TypeScript
- Supabase（データベース）
- Vitest + Testing Library（テスト）
- Vercel（デプロイ）

## ディレクトリ構成
```
src/
├── app/                     # ページとレイアウト
│   ├── page.tsx             # トップページ
│   ├── layout.tsx           # 共通レイアウト
│   └── globals.css          # グローバルスタイル
├── lib/supabase/
│   ├── client.ts            # Supabase クライアントの作成
│   └── checkConnection.ts   # 接続確認
└── instrumentation.ts       # サーバー起動時の処理
```

## コマンド

パッケージマネージャは npm (`package-lock.json`)。

```bash
npm run dev      # 開発サーバー (http://localhost:3000)
npm run build    # 本番ビルド
npm run start    # ビルド結果を起動
npm run lint     # ESLint

npm test                                   # Vitest (対話端末ではウォッチモード、CI やエージェントからは1回で終了)
npx vitest run                             # 全テストを1回だけ実行
npx vitest run __tests__/page.test.tsx     # ファイルを指定して実行
npx vitest run -t "見出しが表示される"       # テスト名で絞り込んで実行

npx next typegen && npx tsc --noEmit       # 型チェック
```

`LayoutProps<"/">` のようなルート型は Next.js が `.next/` 配下に生成するグローバル型なので、型チェックの前に `next typegen` (または `dev` / `build`) が必要。

## アーキテクチャ

タスク管理カンバンを作るためのリポジトリ。現時点では `create-next-app` の雛形にテスト環境と Supabase の接続設定を足した状態で、カンバンの機能、テーブル、データアクセス、状態管理はまだない。

App Router 構成で、アプリのコードは `src/` 配下。インポートエイリアス `@/*` は `./src/*` を指す。

### Next.js の設定 (`next.config.ts`)

- `cacheComponents: true`: データ取得はデフォルトで動的になり、キャッシュする箇所を `use cache` / `cacheLife` / `cacheTag` で指定する。ルートセグメント設定の `runtime` は使えない。クライアント遷移で前のルートは React の `<Activity>` により非表示のまま保持されるため、戻ったときにコンポーネントの state が残る (フォームやダイアログの実装で注意)。
- `partialPrefetching: true`: `<Link>` のプリフェッチはルートごとの App Shell が基本。URL に依存する内容まで先読みするには `prefetch={true}` を指定する。

この2つに関わる実装の前には Context7 MCP で Next.js のドキュメントを確認する (「MCP活用ルール」を参照)。

### Supabase

プロジェクト名は `task-kanban` (東京リージョン)。テーブルやキーなどの現状は Supabase MCP で確認する。

- 環境変数は `.env.example` を雛形にして `.env.local` に設定する。`.env.local` は読み取り禁止で、コミットもしない。
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- クライアントは `src/lib/supabase/client.ts` の `createSupabaseClient()` で作る (`@supabase/supabase-js`)。
- `NEXT_PUBLIC_` の値はブラウザに公開される。secret キーや `service_role` キーは入れない。公開可能キーで誰でもアクセスできるため、テーブルを作るときは RLS を有効にする。
- 認証は未導入。Cookie でセッションを扱う場合は `@supabase/ssr` の追加が必要。
- サーバー起動時に `src/instrumentation.ts` が接続を確認する。失敗したときだけ `console.error` で出力し、サーバーの起動は止めない。成功時は何も出力しない。
  - 確認先は `/auth/v1/health` で、URL とキーの検証まで。データベースへの問い合わせは確認しない。
  - `/rest/v1/` のルートは公開可能キーだと 401 になるため、接続確認には使わない。
  - 失敗のメッセージには URL が含まれる。

### スタイリング

Tailwind CSS v4。PostCSS ではなく、`next.config.ts` の Turbopack ルールで `@tailwindcss/turbopack` ローダーを `*.css` に適用している (`postcss.config` はない)。`tailwind.config` もなく、テーマは `src/app/globals.css` の `@theme inline` と CSS 変数で定義する。ダークモードは `prefers-color-scheme` で切り替わる。

## テスト

- Vitest + Testing Library (jsdom)。テストは `__tests__/` に置き、テスト名は日本語で書く。
- Vitest の `globals` は無効なので、`test` / `expect` などは `vitest` から import する。DOM の後片付けは `vitest.setup.ts` で登録済み。
- `@testing-library/jest-dom` は入っていないため、`toBeInTheDocument()` などのマッチャーは使えない。
- Vitest は `async` な Server Component に対応していない。テストできるのは同期的な Server Component と Client Component。

## コーディングルール
- 変更後は必ず `npm test` でテストが通ることを確認してください
- 変更は1つの関心事に絞り、小さい単位で行ってください
- 指示された範囲以外のコードを変更しないでください

## コーディング規約
- コンポーネントは関数コンポーネントで記述してください
- 変数名・関数名はキャメルケースで書いてください
- コミットメッセージは日本語で書いてください

## テストルール
- 網羅性: 正常系・異常系・境界値を検討してください
- 可読性: テスト名に条件と期待する結果を明示してください
- 保守性: 実装の内部構造ではなくユーザーから見た振る舞いをテストしてください
- 独立性: テスト間で状態を共有しないでください
- 状態遷移: 画面遷移の順方向・逆方向を検証してください
- モック方針: 外部依存のみモック化してください

## 禁止事項
- console.logを本番コードに残さないでください
- 既存のテストを削除しないでください
- any型を使用しないでください

## MCP活用ルール
- Next.js・Supabase・Vitestなどの最新仕様はContext7 MCPを使って公式ドキュメントを確認してください
- Next.js は、`node_modules/next/dist/docs/` の同梱ドキュメントより Context7 を優先してください（`AGENTS.md` の指示よりこのルールを優先します）。バージョンは `package.json` に合わせて指定し、Context7 が使えない場合は同梱ドキュメントを確認してください