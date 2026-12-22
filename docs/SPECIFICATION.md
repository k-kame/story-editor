# Story Editor ソフトウェア仕様書（再構成用リファレンス）

本書は、**Story Editor**（`story-editor`）をゼロから完全に再構成できるように、システム構成・技術スタック・データモデル・状態管理・永続化・タイムライン計算・UI/UX 仕様・ビルド／テスト要件をまとめた技術仕様書である。

---

## 1. 概要・目的

『工学的ストーリー創作入門』の創作メソッド（4パート構成・転換点と情報のサイクル・キャラクター／構造マトリクス・ビートシート）を実行・管理するための**クライアントサイド完結型 Web アプリケーション**。

- **運用形態**: 静的サイト（GitHub Pages 等）およびローカル開発環境（バックエンドサーバーなし）
- **対象言語**: 日本語 UI
- **主要機能（4タブ構成）**:
  1. **コンセプト・テーマ・骨格**: What if? の多段階展開・評価、テーマ定義、物語の骨格（問題・敵・目的）
  2. **キャラクター設計**: 3次元モデルに基づく人物シート、12問の深掘り質問、マトリクス表示制御
  3. **アウトライン・マトリクス**: 7フェーズ×（キャラ行＋構造行）の2次元ビート表、D&D 移動、未配置ビートドック、メソッド支援ガイド
  4. **年表**: 100年〜30分解像度のズーム可能なマルチトラック年表、点／期間イベント、年号全体シフト

---

## 2. 技術スタック・プロジェクト構成

### 2.1 依存パッケージ（`package.json`）

| 区分 | パッケージ | バージョン目安 | 用途 |
|---|---|---|---|
| Runtime | `react`, `react-dom` | `^19.1.0` | UI フレームワーク |
| Runtime | `zustand` | `^5.0.5` | グローバル状態管理 |
| Runtime | `lucide-react` | `^0.511.0` | アイコン |
| Build | `vite` | `^6.3.5` | 開発サーバー・バンドラ |
| Build | `@vitejs/plugin-react` | `^4.5.1` | React JSX/HMR |
| Build | `tailwindcss`, `@tailwindcss/vite` | `^4.1.8` | Tailwind CSS v4 |
| Type | `typescript` | `~5.8.3` | 型チェック |
| Test | `vitest` | `^3.2.4` | 単体テスト |

### 2.2 設定ファイル

- `vite.config.ts`:
  - `base: './'`（GitHub Pages 等のサブパス配信に対応）
  - `plugins: [react(), tailwindcss()]`
  - 環境変数 `TEMP` / `TMP` がある場合は `cacheDir: "${tempBase}/story-editor-vite-cache"` を設定
- `src/index.css`: `@import "tailwindcss";`
- `index.html`: `<html lang="ja">`, `<body class="bg-slate-50 text-slate-900 antialiased">`

### 2.3 ディレクトリ構成

```text
src/
├── main.tsx                        # React エントリポイント
├── App.tsx                         # アプリシェル（ツールバー・タブ・ファイルI/O）
├── index.css                       # Tailwind CSS v4 エントリ
├── types/story.ts                  # 全型定義と定数（PHASES, BEAT_ROLE_LABELS, CHARACTER_QUESTIONS）
├── store/
│   ├── useStoryStore.ts            # Zustand ストア・初期プロジェクト生成・全アクション
│   └── useStoryStore.test.ts       # ストア・永続化・タイムライン計算の単体テスト
├── utils/
│   ├── storage.ts                  # localStorage 自動保存・File System Access API・JSON変換/正規化
│   └── timelineMath.ts             # タイムライン解像度・任意年日時計算・目盛り生成・スナップ/移動
├── data/
│   └── methodGuides.ts             # 7フェーズ別ガイド（PHASE_GUIDES）・シーンチェック（SCENE_CHECKLIST_ITEMS）
└── components/
    ├── CoreElementsEditor.tsx      # タブ1: コンセプト・テーマ・骨格エディタ
    ├── CharacterSheetEditor.tsx    # タブ2: キャラクター設計シート
    ├── MatrixEditor.tsx            # タブ3: アウトライン・マトリクス本体
    ├── BeatModal.tsx               # ビートカード編集モーダル
    ├── UnplacedBeatsDock.tsx       # 未配置ビートドック（右ドロワー）
    ├── MethodGuidePanel.tsx        # メソッド支援ガイド＆チェックリスト（右ドロワー）
    ├── TimelineEditor.tsx          # タブ4: ズーム対応年表エディタ
    ├── TimelineEventModal.tsx      # 年表イベント作成・編集モーダル
    └── MarkdownField.tsx           # インライン編集＆簡易Markdownレンダリング共通部品
```

### 2.4 ビルド・テスト・CI/CD

- `npm run dev` (`vite`) / `npm test` (`vitest run`) / `npm run build` (`tsc -b && vite build`)
- `.github/workflows/deploy.yml`: `master` / `main` プッシュ時に Node.js 22 で `npm ci` → `npm test` → `npm run build` → `dist` を GitHub Pages へデプロイ。

---

## 3. データモデル（`src/types/story.ts`）

### 3.1 ルートオブジェクト `StoryProject`

```ts
interface StoryProject {
  version: string; // '1.0'
  meta: {
    id: string;
    title: string;
    updatedAt: string; // ISO 8601
  };
  coreElements: {
    concept: ConceptData;
    theme: ThemeData;
    skeleton: StorySkeleton;
  };
  characters: CharacterProfile[];
  rows: MatrixRow[];
  columns: MatrixColumn[];
  beats: Record<CellKey, BeatCard[]>; // CellKey = `${rowId}__${colId}`
  unplacedBeats: BeatCard[];
  checklistChecks: Record<string, boolean>;
  timeline: TimelineData;
}
```

### 3.2 フェーズ定義 `PHASES`（7フェーズ固定順序）

| `id` | `shortLabel` | `label` | `subtitle` | `isTurningPoint` | `infoLabel` |
|---|---|---|---|---|---|
| `P1` | `P1` | パート1 | 設定 | `false` | — |
| `PP1` | `PP1` | プロットポイント1 | 敵の提示 | `true` | `情報1（敵の提示）` |
| `P2` | `P2` | パート2 | 反応 | `false` | — |
| `MP` | `MP` | ミッドポイント | 転換点 | `true` | `情報2（転換点）` |
| `P3` | `P3` | パート3 | 攻撃 | `false` | — |
| `PP2` | `PP2` | プロットポイント2 | 最終情報 | `true` | `情報3（最終情報）` |
| `P4` | `P4` | パート4 | 解決 | `false` | — |

### 3.3 コア要素（`coreElements`）

- **`ConceptData`**: `whatIf: string`, `whatIfChain: string[]`, `genre: string`, `evaluations: { originality, freshTwist, settingReady, compellingQuestion, drivesPlot }`（各 `boolean`）, `turningPointWhatIfs: { PP1, MP, PP2 }`, `notes: string`
- **`ThemeData`**: `statement: string`, `arcConnection: string`, `notes: string`
- **`StorySkeleton`**: `problem: string`, `enemy: string`, `goal: string`

### 3.4 キャラクター（`CharacterProfile`）

- 基本情報: `id`, `name`, `role`, `affiliation`, `age`, `appearance`, `showInMatrix: boolean`, `notes`
- `categories`（9項目）:
  1. `socialStance`（1a. 社会との関わり方）
  2. `surface`（1b. 特徴・嗜好）
  3. `innerDemon`（2. 内面の悪魔との葛藤）
  4. `innerOuterGap`（3. 内面と外面のギャップ・葛藤）
  5. `backstory`（4. バックストーリー）
  6. `worldview`（5. 世界観・倫理観）
  7. `goalAndMotive`（6. ゴールと動機）
  8. `actions`（7. 決断・行動・態度）
  9. `arc`（8. 人物のアーク）
- `questionAnswers: Record<string, string>`: `CHARACTER_QUESTIONS`（全12問、`q_backstory` 〜 `q_arc_end`）への回答

### 3.5 マトリクス・ビート

- `MatrixRow`: `id`, `section: 'character' | 'structure'`, `characterId?`, `label`, `subLabel?`, `color?`
- `MatrixColumn`: `id`, `phase: PhaseId`, `label`, `insightNote?`, `shiftNote?`（転換点列のみ使用）
- `BeatRole`: `'setup'`（設定） | `'turning_point'`（転換点） | `'payoff'`（回収） | `'bridge'`（つなぎ） | `'other'`（その他）
- `BeatCard`: `id`, `title`, `role`, `progressInfo`, `endingQuestion`, `body`, `tags: string[]`
- `CellKey`: `` `${rowId}__${colId}` ``（`makeCellKey(rowId, colId)` で生成）

### 3.6 年表（`TimelineData`）

- `TimelineResolution`: `'100y' | '10y' | '1y' | '1mo' | '1w' | '1d' | '1h' | '30m'`
- `TimelinePoint`: `{ year: number; month: number; day: number; hour: number; minute: number }`（`year` は 0 や負数も許容）
- `TimelineTrack`: `{ id: string; label: string }`
- `TimelineEvent`: `{ id, trackId, laneRow?: 0 | 1, title, description, start: TimelinePoint, end?: TimelinePoint, color?: string }`
- `TimelineData`: `{ eraLabel: string; baseYear: number; tracks: TimelineTrack[]; events: TimelineEvent[] }`

---

## 4. 状態管理・ビジネスロジック（`src/store/useStoryStore.ts`）

### 4.1 初期プロジェクト（`createDefaultProject()`）

- 起動時は `loadAutosave() ?? createDefaultProject()` で初期化し、`dirty = false`。
- 初期キャラクター: `キャラ1（主人公）`（role: `主人公`）、`キャラ2`、`キャラ3`（すべて `showInMatrix: true`）。
- 初期行: 上記3名に対応する `character` 行 3本 ＋ `structure` 行 3本（`障害`, `(サブ)コンセプト`, `テーマ`）。
- 初期列: `PHASES` 各1列ずつ計7列（通常列は `${phase.label}（${phase.subtitle}）`、転換点列は `infoLabel` と `insightNote: ''`, `shiftNote: ''`）。
- 初期年表: `eraLabel: '西暦'`, `baseYear: 2026`, `tracks: ['全体の出来事', '主人公']`, `events: []`。

### 4.2 状態変更時の共通ルール

- プロジェクト内容を更新するすべてのアクションは `dirty = true` にし、`meta.updatedAt` を現在時刻の ISO 文字列に更新する（`touchProject`）。

### 4.3 主要アクションと不変条件

- **キャラクター操作**:
  - `addCharacter(name?, alsoAddRow = true)`: キャラを追加し、`alsoAddRow` が真なら `character` セクション末尾に行を追加。
  - `updateCharacter(charId, patch)`: 名前変更時、紐づく行の `label` が変更前のキャラ名と一致していた場合のみ行ラベルを自動同期する。
  - `moveCharacter(charId, direction)`: キャラ配列を上下移動し、マトリクスの `character` 行もキャラ順に再整列する（未紐付け行はキャラセクション末尾に維持）。
  - `toggleCharacterInMatrix(charId)`: `showInMatrix` を反転。非表示にしても行データ・セル内ビートは削除せず保持する。
  - `deleteCharacter(charId)`: キャラ本体・紐づく `character` 行・該当行のすべてのビートを削除する。
- **マトリクス列操作**:
  - `insertColumn(targetColId, position)`: 対象列と同じ `phase` の列を左/右に挿入（ラベルは `${shortLabel}-${samePhaseCount + 1}`）。
  - `moveColumn(colId, direction)`: **同一 `phase` 内に限定して**左右移動（フェーズ境界は越えない）。
  - `deleteColumn(colId)`: **同一 `phase` に2列以上ある場合のみ削除可能**（各フェーズ最低1列を維持）。削除時は該当列のビートも削除。
- **マトリクス行操作**:
  - `insertRow(targetRowId, position, asSplit = false)`: `asSplit = true` の場合、対象行の `section` / `characterId` / `label` を引き継ぎ、`subLabel: '内面・アーク'` を持つ分割行を挿入する。
  - `moveRow(rowId, direction)`: **同一 `section` 内**、かつ `character` 行の場合は**同一 `characterId` 内**でのみ上下移動可能（キャラ間の順序変更は `moveCharacter` が担う）。
  - `deleteRow(rowId)`: `character` 行は同一 `characterId` が2行以上ある場合のみ（分割行のみ削除可）、`structure` 行はセクション内に2行以上ある場合のみ削除可。削除時は該当行のビートも削除。
- **ビート操作（セル・未配置ドック）**:
  - `addBeat` / `updateBeat` / `deleteBeat` / `moveBeat`: セル配列が空になった場合は `beats[key]` のキー自体を削除する。
  - `addUnplacedBeat` / `updateUnplacedBeat` / `deleteUnplacedBeat` / `placeBeatFromDock` / `unplaceBeatToDock`: 未配置ドックとマトリクスセル間の双方向移動。
- **年表操作**:
  - `shiftTimelineYears(deltaYears)`: `baseYear` と全イベントの `start.year`（および `end?.year`）に `deltaYears` を加算。
  - `updateTimelineEvent(eventId, patch)`: `'end' in patch && patch.end === undefined` の場合は `delete merged.end` で期間イベントを点イベントへ戻す。
  - `deleteTimelineTrack(trackId)`: 最低1トラックは残す。削除時はそのトラックに属するイベントも削除する。

---

## 5. 永続化・マイグレーション（`src/utils/storage.ts`）

1. **自動保存**:
   - `project` 変更のたびに `localStorage` の `story-editor:autosave:v1` へ JSON 保存（容量エラーは無視）。
   - アクティブタブは `story-editor:activeTab:v1` に保存。
2. **ファイル入出力**:
   - **File System Access API 対応ブラウザ**: `showOpenFilePicker` / `showSaveFilePicker` を使用し、開いた・保存したハンドルをメモリ上の `activeFileHandle` に保持。`保存`（および `Ctrl+S` / `Cmd+S`）でアクティブハンドルへ上書き保存（未保持なら SavePicker を開く）。
   - **フォールバック（非対応ブラウザ）**: `<input type="file">` で読み込み、`Blob` + `<a download="${safeTitle}.story.json">` でダウンロード保存（タイトルの禁止文字 `[\\/:*?"<>|]` は `_` に置換）。
3. **JSON パース・後方互換正規化（`parseStoryProject`）**:
   - 必須構造（`meta`, `rows[]`, `columns[]`, `beats`）を検証し、不正ならエラーを投げる。
   - 欠損フィールド（`coreElements` の各プロパティ、`characters` の各属性、`unplacedBeats`, `checklistChecks`, `timeline`）にデフォルト値を補完する。
   - `section === 'character'` かつ `characterId` が未設定（または存在しない）レガシー行に対しては、`char-legacy-${row.id}` の `CharacterProfile` を自動生成して紐付ける。

---

## 6. 年表の時刻計算・座標ロジック（`src/utils/timelineMath.ts`）

### 6.1 解像度テーブル（`TIMELINE_RESOLUTIONS`）

| `id` | `label` | `approxMinutesPerTick` | `tickWidthPx` |
|---|---|---|---|
| `100y` | 100年ごと | `100 * 365.2425 * 1440` | `110` |
| `10y` | 10年ごと | `10 * 365.2425 * 1440` | `110` |
| `1y` | 1年ごと | `365.2425 * 1440` | `100` |
| `1mo` | ひと月ごと | `30.436875 * 1440` | `100` |
| `1w` | 一週間ごと | `7 * 1440` | `100` |
| `1d` | 一日ごと | `1440` | `96` |
| `1h` | 一時間ごと | `60` | `88` |
| `30m` | 30分ごと | `30` | `88` |

### 6.2 任意年変換・目盛り・スナップ

- **`pointToMinutes` / `minutesToPoint`**: `new Date(0)` に `setUTCFullYear(p.year, p.month - 1, p.day)` と `setUTCHours(p.hour, p.minute, 0, 0)` を適用し、UTC ミリ秒を 60000 で割った整数分で扱う（0年や負の年もラウンドトリップ可能）。
- **`generateTimelineTicks`**: 表示範囲 `[viewStartMinutes, viewEndMinutes]` に対して解像度に応じた目盛り（最大200個）を生成する。年・月の境界では `subLabel` に暦名や年を付与し、年編集可能なティックには `year` を持たせる。
- **`snapPointToResolution`**: レーン上のダブルクリック新規作成時に、現在の解像度より細かい単位を初期値（月=1, 日=1, 時=0, 分=0 または 30分単位）へ丸める。
- **`moveEventPreservingSubUnits`**: イベントの D&D 移動時に、現在の解像度以上の単位のみを更新し、**より細かい単位（例: `1y` 表示中の月・日・時・分）は元の値を維持**する。期間イベント（`end` あり）は開始との差分（年解像度では年数差、それ以外は分数差）を `end` にも適用する。

---

## 7. 画面・UI コンポーネント仕様

### 7.1 アプリシェル（`App.tsx`）
- 上部ツールバー: アプリバッジ、`作品タイトル` 入力、ファイル名と保存状態（`● 未保存` / `✓ 保存済み`）、`新規`・`開く`・`保存`・`JSON出力` ボタン。`Ctrl+S` / `Cmd+S` で保存、`新規` 時に `dirty` なら確認ダイアログ。操作結果を右下トースト（3秒自動消去）で表示。
- タブナビゲーション: `1. コンセプト・テーマ・骨格` / `2. キャラクター設計（N）` / `3. アウトライン・マトリクス` / `4. 年表`（デフォルト `matrix`）。

### 7.2 共通 Markdown フィールド（`MarkdownField.tsx`）
- 通常時はプレビュー表示（未入力時はプレースホルダ）、**ダブルクリックまたは鉛筆ボタンで編集モード**（`<textarea>`）へ切替。
- `Esc` / `Ctrl+Enter` / `Cmd+Enter` / フォーカス外れでプレビューへ戻る。
- 編集時の入力補助: `- ` または `* ` で始まる行の `Enter` で箇条書き自動継続（空の箇条書き行で `Enter` すると箇条書き解除）、`Tab` / `Shift+Tab` で 2スペース単位のインデント増減（IME 変換中 `isComposing` は無視）。
- プレビュー対応構文: 見出し（`#`, `##`, `###`）、水平線（`---`）、箇条書き（`-`, `*`, 番号付き）、インライン（`` `code` ``, `**bold**`, `*italic*`）。

### 7.3 タブ1: `CoreElementsEditor.tsx`
- 2カラム構成（PC幅 `lg:grid-cols-2`）。
- 左カラム: メイン「What if?」、ジャンル、多段階「What if?」チェーンの追加・削除、コンセプト評価基準（5項目チェック＋達成数表示）、転換点ごと（`PP1`, `MP`, `PP2`）の What if?、コンセプトメモ。
- 右カラム: テーマ定義（テーマ文・人物アークとの連動・補足メモ）、物語の骨格（【問題】【敵】【目的】）。

### 7.4 タブ2: `CharacterSheetEditor.tsx`
- 左サイドバー（幅 `w-64`）: 登場人物一覧、追加ボタン、マトリクス表示 ON/OFF チェックボックス、上下移動ボタン。
- 右メイン領域:
  - 基本プロフィールカード（キャラクター名、役割、所属、年齢、削除ボタン、`MarkdownField` による容姿・性格）。
  - 3次元・9カテゴリの `MarkdownField`（第1の次元：外面 → 第2の次元：内面とギャップ・原因 → 価値観と動機 → 第3の次元：決断とアーク）。
  - 折りたたみ式の「人物についての質問リスト（12問）」（回答済み件数表示）。
  - 自由メモ（`MarkdownField`）。

### 7.5 タブ3: `MatrixEditor.tsx` / `BeatModal.tsx` / `UnplacedBeatsDock.tsx` / `MethodGuidePanel.tsx`
- **2段スティッキーヘッダ**: 上段に7フェーズ（転換点フェーズ `PP1`, `MP`, `PP2` は琥珀色ハイライト）、下段に個別列（列ラベル編集、左/右に列分割挿入、左右移動、削除）。
- **スティッキー左列（縦軸）**: 上段に `showInMatrix` が真のキャラクター行（`シート` ボタンでタブ2へ直接遷移可、行分割でサブラベル付き行を追加可）、破線区切りの下段に構造行（ラベル編集、行分割・挿入・上下移動・削除、`構造行を追加` ボタン）。
- **ビートセル**: 役割バッジ色分け・タイトル・進展情報をカード表示。クリックで `BeatModal` 編集、ドラッグ＆ドロップで別セルまたは右ドロワー `UnplacedBeatsDock` へ移動（逆配置も可）。
- **因果フローフッター**: 転換点列のみ「まとめ／ひらめき」「行動変容（次のパートへ）」の入力欄を表示。
- **右ドロワー**:
  - `UnplacedBeatsDock`: クイック追加フォーム、ドラッグ可能なカード一覧、D&D 受け入れ。
  - `MethodGuidePanel`: 「構成ガイド・チェック（フェーズ別ミッション・ルール・チェックリスト）」と「シーンチェック（8項目）」の2タブ。

### 7.6 タブ4: `TimelineEditor.tsx` / `TimelineEventModal.tsx`
- **定数**: `TRACK_HEADER_WIDTH = 224`、`TIMELINE_CANVAS_WIDTH = 3600`。
- **ツールバー**: 暦名（`eraLabel`）、基準年（`baseYear`）、`基準年へ` ジャンプ、左右パンボタン、解像度セレクタ＋拡大/縮小ボタン、`出来事を追加` ボタン。
- **操作性**:
  - マウスホイール上下でカーソル位置をピボットに解像度を拡大・縮小（`Shift+ホイール` または横スワイプで横スクロール）。
  - 上部ルーラーの年目盛り（または年付きサブラベル）をダブルクリックすると年入力欄になり、確定時に全イベントの年をシフトする。
  - 各トラック（`laneRow: 0 | 1` の上下2段）をダブルクリックすると、クリック位置を現在解像度にスナップした日時で `TimelineEventModal` を開く。
  - イベントカードをクリックで編集、ドラッグ＆ドロップで別トラック・別段・別日時へ移動（`moveEventPreservingSubUnits`）。
  - `TimelineEventModal`: タイトル、レーン選択、開始日時（年/月/日/時/分）、期間イベント切替＋終了日時、表示色（6色: `indigo`, `amber`, `emerald`, `rose`, `sky`, `slate`）、詳細メモ、削除。

---

## 8. 単体テスト仕様（`src/store/useStoryStore.test.ts`）

最低限以下を Vitest で自動検証する：
1. 初期プロジェクト構成（7列、キャラ行3本、構造行3本）
2. 同一フェーズ内での列の挿入・移動・削除および最後の1列の削除保護
3. 行の分割挿入（`subLabel: '内面・アーク'`）
4. ビートの追加・更新・移動・削除および空セルキーの削除
5. プロジェクト JSON のシリアライズ／パースのラウンドトリップ
6. コア要素（コンセプト・テーマ・骨格）の更新
7. キャラクター CRUD、行ラベル同期、表示トグル時のデータ保持、並び替え連動、旧形式 JSON の正規化
8. 未配置ビートドックとチェックリスト状態の操作
9. 年表トラック・イベント操作、年全体シフト、期間→点イベントへの戻し、0年・負の年を含む時刻変換、解像度スナップ、下位単位保持の D&D 移動
