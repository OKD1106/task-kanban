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
├── components/
│   ├── KanbanBoard.tsx          # 画面の組み立てと、開いているダイアログの管理
│   ├── useTasks.ts              # 一覧の取得、追加・編集・削除・移動の状態管理
│   ├── BoardSkeleton.tsx        # 読み込み中の表示
│   ├── BoardLoadError.tsx       # 読み込み失敗の表示と再読み込み
│   ├── TaskBoard.tsx            # 列の並びと、ドラッグでの移動の受け付け
│   ├── TaskColumn.tsx           # 列 (ドロップ先)
│   ├── TaskCard.tsx             # カード (ドラッグの設定と内容の表示)
│   ├── DueDate.tsx              # カードの期限表示
│   ├── TaskCardActions.tsx      # カードの操作 (移動用ハンドル、編集、削除)
│   ├── dragSettings.ts          # dnd-kit のセンサーと読み上げ文言
│   ├── TaskDialogs.tsx          # 追加・編集・削除のダイアログの切り替え
│   ├── TaskFormDialog.tsx       # 追加・編集のダイアログ
│   ├── TaskForm.tsx             # 追加・編集で共用するフォーム
│   ├── StatusSelect.tsx         # ステータスの選択欄
│   ├── DeleteConfirmDialog.tsx  # 削除の確認ダイアログ
│   ├── statusColors.ts          # ステータスの色の目印
│   ├── useReturnFocus.ts        # ダイアログを閉じたときにフォーカスを戻す
│   └── ui/                      # shadcn/ui の部品
├── lib/
│   ├── utils.ts                 # cn (shadcn CLI が生成)
│   ├── tasks/tasks.ts           # タスクの型、ステータス定義、入力検証、CRUD
│   ├── tasks/dueDate.ts         # 期限の判定、表示形式、並び順
│   └── supabase/
│       ├── client.ts            # Supabase クライアントの作成
│       ├── database.types.ts    # テーブルの型 (Supabase MCP で生成)
│       └── checkConnection.ts   # 接続確認
└── instrumentation.ts           # サーバー起動時の処理
__tests__/
├── *.test.ts(x)                 # テスト
└── helpers/                     # Supabase の偽サーバー、Radix UI とドラッグ用の jsdom 補助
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

App Router 構成で、アプリのコードは `src/` 配下。インポートエイリアス `@/*` は `./src/*` を指す。

タスクの一覧・追加・編集・削除を実装済み。ステータスは、カードのハンドルを別の列へドラッグするか、編集フォームで変更する (列内の並び替えとリアルタイム同期はない)。

### データの流れ

`page.tsx` (Server Component) は見出しと `KanbanBoard` を置くだけで、データはブラウザから Supabase に直接読み書きする (Server Actions や Route Handler は使っていない)。

- コンポーネントは Supabase を直接呼ばず、`src/lib/tasks/tasks.ts` の関数を使う。関数は失敗時に throw し、更新・削除は対象が0件でも失敗になる (`.select().single()`)。
- タスクの状態は `useTasks` フックで持ち、`KanbanBoard` が呼び出す。開いているダイアログは `KanbanBoard` が持つ。追加・編集は返ってきた行で、削除は成功後に一覧を更新する (再取得はしない)。
- ドラッグでの移動だけは先に画面を更新し、`updateTaskStatus` で `status` のみを保存する。失敗したら元の列に戻す。保存中のカードは移動・編集・削除できない。
- Supabase クライアントは最初の操作で作る。レンダリング中に作ると、ビルド時の事前レンダリングで環境変数が必要になる。
- 入力の上限 (タイトル100文字、説明1000文字) は `validateTaskInput` と DB の check 制約の両方にあるため、変えるときは両方を直す。文字数は DB の `char_length` に合わせてコードポイントで数えるので、`maxLength` 属性は使っていない。
- 期限日 (`due_date`) は任意で、`YYYY-MM-DD` の文字列で扱う。「今日」は端末の日付で判定し、3日後までを「まもなく」とする。Done には警告を出さない。列の中は期限の近い順 (期限なしは後ろ、同じ期限は作成順)。
- ステータスを増やすときは、`tasks.ts` の `statuses` と DB の check 制約を直す。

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
- テーブルは `public.tasks` のみ。列は `id` (uuid)、`title`、`description` (既定は空文字)、`status` (`todo` / `in_progress` / `done`)、`due_date` (date、null 可)、`created_at`。一覧は `created_at` の昇順。
- `tasks` は RLS 有効で、`anon` に select / insert / update / delete を許可している (ポリシーの条件はすべて `true`)。URL を知る人は誰でも操作できる。認証を導入するときは、`authenticated` への権限付与 (現在はない) とポリシーの見直しが必要。
- スキーマの変更は Supabase MCP の `apply_migration` で行う。マイグレーションはリモートにだけあり、リポジトリに SQL ファイルはない。
  - 新しいテーブルでは、RLS の有効化、ポリシー、ロールへの `grant` をまとめて指定する。
  - 変更後は `get_advisors` (security) で確認し、`generate_typescript_types` の結果で `database.types.ts` を更新する (現在は `Tables<>` などの補助型を省いている)。
- サーバー起動時に `src/instrumentation.ts` が接続を確認する。失敗したときだけ `console.error` で出力し、サーバーの起動は止めない。成功時は何も出力しない。
  - 確認先は `/auth/v1/health` で、URL とキーの検証まで。データベースへの問い合わせは確認しない。
  - `/rest/v1/` のルートは公開可能キーだと 401 になるため、接続確認には使わない。
  - 失敗のメッセージには URL が含まれる。

### デプロイ (Vercel)

Vercel に GitHub 連携でデプロイしている。公開 URL はここに書かず、Vercel のダッシュボードで確認する。

- `main` へのプッシュで本番環境に、それ以外のブランチへのプッシュでプレビュー環境に自動デプロイされる。`main` へのプッシュはそのまま公開になるので、事前にテスト、lint、型チェックを通す。
- ローカルのコミットやマージは、プッシュするまで反映されない。
- 環境変数 (`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) は Vercel のプロジェクト設定で管理する (`.env.local` は使われない)。`NEXT_PUBLIC_` の値はビルド時に埋め込まれるため、変更したら再デプロイする。
- 認証がないため、公開 URL を知る人は誰でもタスクを操作できる。

### UI コンポーネント

shadcn/ui (Radix ベース、`components.json` の `style` は `radix-nova`、アイコンは lucide-react)。

- 部品の追加は `npx shadcn@latest add <name>`。`cn` は `cn` パッケージから import する。
- `ui/dialog.tsx` は閉じるボタンの読み上げ名を「閉じる」に変えている。部品を追加・再生成するときは上書きに注意する。
- ダイアログは開いている間だけマウントし、`DialogTrigger` を使わないため `useReturnFocus` でフォーカスを戻す。
- 送信中のダイアログは閉じないようにする。

### ドラッグ&ドロップ

`@dnd-kit/react` (0.x 系。旧版の `@dnd-kit/core` とは API が違う) を使う。マウス、タッチ、キーボードで操作できる。

- 移動はハンドルからだけ始める。保存中もフォーカスを保てるよう、ハンドルは `disabled` 属性ではなく `useDraggable` の `disabled` で無効にする。
- 読み上げの文言は `dragSettings.ts` で日本語にしている。

### スタイリング

Tailwind CSS v4。PostCSS ではなく、`next.config.ts` の Turbopack ルールで `@tailwindcss/turbopack` ローダーを `*.css` に適用している (`postcss.config` はない)。`tailwind.config` もなく、テーマは `src/app/globals.css` の `@theme inline` と CSS 変数で定義する。ダークモードは `prefers-color-scheme` で切り替わる (`.dark` クラスは使わないので、shadcn CLI が `@custom-variant dark` や `.dark` を追加した場合は戻す)。

## デザインルール

画面を追加・変更するときは、以下に合わせる。

### 部品

- ボタン、入力欄、選択欄、ダイアログなどは素の HTML 要素で作らず、`@/components/ui` の shadcn/ui を使う。足りない部品は `shadcn add` で追加する。
- `components/ui/` のファイルは原則そのまま使い、見た目の調整は利用側の `className` と `variant` / `size` で行う。
- 使い分け:

| 用途 | 部品 |
| --- | --- |
| 画面の主操作 | `Button` (default)。一覧上部の追加ボタンは `size="lg"` |
| キャンセル・再読み込み | `Button variant="outline"` |
| カード内の操作 | `Button variant="ghost" size="icon-sm"` |
| 削除の実行 | `Button variant="destructive"` |
| 入力を伴う操作 | `Dialog` |
| 取り消せない操作の確認 | `AlertDialog` |
| エラー表示 | `Alert variant="destructive"` |
| 読み込み中 | `Skeleton` (実際の配置に近い形にする) |
| 件数などの補足 | `Badge` |

### 色

- ニュートラル (白・黒・グレー) を基調にし、`bg-background` / `bg-muted` / `text-muted-foreground` / `text-destructive` などのテーマ変数で指定する。`text-red-600` や `#fff` などの固定色は使わない。テーマ変数はライトとダークの両方に定義する。
- 例外はステータスの色の目印だけ。`src/components/statusColors.ts` で定義する (Todo は sky、In Progress は amber、Done は emerald)。
- 色だけで情報を伝えない。色の目印には文字のラベルを添え、目印は `aria-hidden="true"` にする。

### レイアウトと文字

- ページの幅と余白は `mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12`。
- ボードはモバイルで1列、`md` 以上で3列。幅 375px で横スクロールが出ないようにする。
- 間隔は、列の間とセクションの間が `gap-4`、カードの間が `gap-2`、フォームの項目間が `gap-4`、ラベルと入力欄の間が `gap-2`。
- 角丸は列・カードが `rounded-xl`。影は控えめにする (カードは `shadow-xs`、ホバーで `shadow-md`)。
- 見出しは、ページが `text-3xl font-bold tracking-tight`、列が `font-semibold`、カードが `font-medium`。
- 利用者が入力した文字列には `wrap-anywhere` を付け、長い単語ではみ出さないようにする。説明は `whitespace-pre-wrap` で改行を保つ。
- 0件のときは、点線の枠と `text-muted-foreground` の案内文を表示する。

### 操作とアクセシビリティ

- 画面の文言は日本語にする (ステータス名の Todo / In Progress / Done は除く)。shadcn/ui の生成コードに含まれる英語の読み上げ文言も直す。
- アイコンは lucide-react を使う。アイコンだけのボタンには、対象が分かる `aria-label` (例: `「牛乳を買う」を編集`) と `title` を付ける。
- 入力欄は `Label` と関連付ける。
- 長い内容のダイアログは、高さを画面内に収めてスクロールできるようにする。
- 見た目を変えたら、Playwright MCP で幅 1280px と 375px、ライトとダークの表示を確認する。

## テスト

- Vitest + Testing Library (jsdom)。テストは `__tests__/` に置き、テスト名は日本語で書く。
- Vitest の `globals` は無効なので、`test` / `expect` などは `vitest` から import する。DOM の後片付けは `vitest.setup.ts` で登録済み。
- `@testing-library/jest-dom` は入っていないため、`toBeInTheDocument()` などのマッチャーは使えない。
- Vitest は `async` な Server Component に対応していない。テストできるのは同期的な Server Component と Client Component。
- `@testing-library/user-event` は入っていないため、操作は `fireEvent` で行う。
- タスクを扱うテストは supabase-js をモックせず、`__tests__/helpers/fakeSupabase.ts` の `setupFakeSupabase()` で `fetch` を置き換える。失敗 (`fail`) と応答の保留 (`hold`) も再現できる。`afterEach` で `vi.unstubAllEnvs()` と `vi.unstubAllGlobals()` を呼ぶ。
  - 偽サーバーは `tasks` への今の使い方だけに対応し、並び順や DB の制約は再現しない。クエリやテーブルを増やすときは偽サーバーも更新する。
- ドラッグのテストは `__tests__/helpers/dnd.ts` の `installDragSupport()` と `dragByKeyboard()` を使う。jsdom にないレイアウトと API を補うため、後片付けで `vi.restoreAllMocks()` も呼ぶ。マウスとタッチの操作はブラウザで確認する。
- Radix の Select は jsdom にない API を使うため、`__tests__/helpers/radix.ts` の `installRadixSupport()` を使う。Select はキーボード操作 (`keyDown`) で開いて選ぶ。
- モーダルの表示中は背景が `aria-hidden` になるので、背景の要素はダイアログが閉じるのを待ってから取得する。実際の表示やフォーカスの動きはブラウザで確認する。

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