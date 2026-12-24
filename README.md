# Buturi Lab — 高校力学 2D物理学習ゲーム（コース進行・多形式実験対応）

高校物理の**力学分野**に特化した、ブラウザ動作の2D物理学習ゲームです。
単なる選択クイズではなく、**数値入力・力の向き全指定・関係式組み立て・条件変更**をそのまま2D物理シミュレーションへ反映し、誤った仮説でも動かして「なぜズレたか」を体感できます。

- **公開URL（GitHub Pages）**: https://lumiere2110.github.io/buturi/
- **計算方針**: 四則演算・分数・小数・公式代入・関係式構築まで（微積分・連立方程式・二次方程式の求解UIなし）
- **物理表記**: LaTeX 記法は UI に使わず、プレーン表記（`m`, `g`, `N`, `mu`, `v0`, `a`, `F_g`, `N_force`, `f_k`, `T`, `F_ext`）で統一

---

## 主な機能

### 1. マリオ型コース進行システム
- 各ステージ内にノード接続された **コースマップ（Course 1-1, 1-2, 1-3, 1-4...）** を用意
- 初期状態は各ステージ最初のコースのみ解放、クリアすると次コースがアンロック
- 各コースは2〜3問の多形式問題で構成され、全問クリアでコースクリア演出＋次コース遷移ボタンを表示
- 進捗は `localStorage` に自動保存（開発・確認用デバッグ領域に「全コース解放トグル」「進捗リセット」を配置）

### 2. 5種類の問題レパートリー（型安全ユニオン設計）
同一コース内で同じ形式が連続しないように混在させています：
1. **`choice`（選択・予測）**: 動きの方向や軌道を予想し、実体と予想ゴーストを比較
2. **`numeric-sim`（数値シミュレーション）**: 質量 `m2`・動摩擦係数 `mu`・初速度 `v0` を数値入力し、安全クランプ（NaN / Infinity ガード）付きで2D物理エンジンへ直接反映（±5% または指定レンジ判定）
3. **`vector-directions`（力の向き全指定）**: 候補の力（`F_g`, `N_force`, `f_k`, `F_ext`, `T`）すべてに8方向または「なし」を指定し、指定した向きの合力でそのままシミュレーション実行（各力の理由解説付き）
4. **`formula-build`（関係式組み立て）**: パーツ（`m`, `a`, `F_g_para`, `f_k`, `T`, `=`, `+`, `-`, `×` 等）で式を組み、安全な再帰下降パーサー（`eval`不使用）で計算した値どおりに動かす
5. **`condition-predict`（条件変更・考察）**: 摩擦 ON/OFF・傾斜角・質量などを切り替えて基準ゴーストと比較検証

### 3. 収録ステージ＆コース（全3ステージ・8コース・20問）
- **W1. 斜面上の物体**（4コース）
  - **Course 1-1（現象の観察）**: `choice` → `vector-directions`
  - **Course 1-2（摩擦と力の分解）**: `vector-directions` → `choice` → `condition-predict`
  - **Course 1-3（質量・条件の数値実験）**: `numeric-sim`（斜面＋滑車のおもり `m2`） → `condition-predict`（20°→45°）
  - **Course 1-4（総合コース）**: `formula-build` → `vector-directions`（上向き押し上げ時の反転摩擦） → `numeric-sim`（目標ゾーン到達の `mu` 調整）
- **W2. 放物運動**（2コース）
  - **Course 2-1（水平投射の基本）**: `choice` → `vector-directions` → `numeric-sim`（初速度 `v0`）
  - **Course 2-2（飛距離の法則）**: `formula-build` → `condition-predict`（質量変更）
- **W3. 張力・プーリー**（2コース）
  - **Course 3-1（定滑車とつり合い）**: `choice` → `vector-directions` → `numeric-sim`（つり合い質量 `m2`）
  - **Course 3-2（張力と運動方程式）**: `formula-build` → `condition-predict`（質量差変更）

---

## ディレクトリ構成

```text
buturi/
├── index.html
├── package.json
├── vite.config.ts
├── .github/workflows/pages.yml
└── src/
    ├── App.tsx
    ├── styles/app.css
    ├── types/physics.ts                 # Stage / Course / 5種Problem / Progress 型定義
    ├── data/
    │   ├── catalog.ts                   # レベル・分野・問題タイプ・8方向定義
    │   └── stages/
    │       ├── index.ts                 # ステージ＆コースレジストリ
    │       ├── inclinedPlane.ts         # W1: 斜面上の物体（4コース）
    │       ├── projectileMotion.ts      # W2: 放物運動（2コース）
    │       └── pulleyTension.ts         # W3: 張力・プーリー（2コース）
    ├── engine/
    │   ├── vectorMath.ts                # NaN安全クランプ・8方向角度変換・ベクトル合成
    │   ├── formulaEvaluator.ts          # 安全な文字式評価器
    │   ├── progress.ts                  # マリオ型コースアンロック＆localStorage管理
    │   ├── simulation.ts                # 2D物理シミュレーション（3ステージ×5問題形式）
    │   ├── evaluator.ts                 # 許容誤差・方向理由解説付き判定エンジン
    │   └── __tests__/
    │       └── physicsEngine.test.ts    # Vitest 単体テスト
    └── components/
        ├── HeaderNav.tsx
        ├── SelectionFlow.tsx
        ├── CourseMapView.tsx            # SVGノード接続コースマップ＋デバッグバー
        ├── PhysicsCanvas.tsx            # 高DPI Canvas（再生/停止/リセット/0.25xスロー/ゴースト）
        ├── GameplayView.tsx             # マルチ問題コース進行＆クリア演出
        └── answers/
            ├── ChoicePanel.tsx
            ├── NumericSimPanel.tsx
            ├── VectorDirectionsPanel.tsx
            ├── FormulaBuildPanel.tsx
            └── ConditionPredictPanel.tsx
```

---

## 起動・テスト・ビルド手順

```bash
npm install
npm run dev        # ローカル開発サーバー起動
npm test           # Vitest 物理演算・判定・解放ロジック単体テスト
npm run typecheck  # TypeScript 型チェック
npm run build      # 本番ビルド
```
