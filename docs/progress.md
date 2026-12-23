# Speech Motion 開発引き継ぎ

2026-12-23 更新。Mac への移行と POP 版の字幕アニメーションの実機確認が完了。[PR #7](https://github.com/kmt-z/speech-motion/pull/7) で開発版 `dev` に統合済み（`4ed20e9`）。作業ブランチ `feature/caption-volume` は GitHub と Mac の両方で削除済み。

「話し方が、字幕に現れる。」をテーマにした日本語の発表練習用 Web アプリ。次の候補は **音声分析を止めずに字幕を表示・非表示にする機能**。次の作業は開発者と確認して決める。画面全体のリニューアルは最後に行う。

すでにセットアップ済みの Mac では [作業再開の手順](#5-作業再開の手順) から始める。

## 1. Mac で初めて起動する

Git、Node.js 24 系（npm 同梱）、PC 版 Google Chrome を用意する。Windows での確認環境は Node.js v24.20.0、npm 11.19.0。エディタは VS Code を使用。非公開リポジトリにアクセスできる GitHub アカウントで Git の認証を行う。

ターミナルでバージョンを確認する。

```sh
git --version
node --version
npm --version
```

初回だけ、ホームフォルダに開発版を取得する。すでに同名のフォルダがある場合は中身を確認し、既存の作業を保護する。

```sh
cd ~
git clone --branch dev https://github.com/kmt-z/speech-motion.git
cd speech-motion
git status -sb
git log -1 --oneline
```

`dev` を開いていることを確認する。VS Code と Codex ではプロジェクト全体の `~/speech-motion` を開く。Windows の作業フォルダ名は以前の `live-visual-ai` から変更済み。

続けてフロントエンドを準備する。`npm ci` はロックファイルに従って依存関係を再インストールする。Windows の node_modules や dist をコピーする必要はない。

```sh
cd frontend
npm ci
npm run lint
npm run build
npm run dev
```

Lint はコードのチェック、build は型チェックと本番用ファイルの生成、dev はローカル起動。Chrome でターミナルの Local に表示された URL（通常 http://localhost:5173/ ）を開く。停止は Control + C。開発サーバーがすでに起動していたらその URL を使う。バックエンド起動や API キーは不要。

### Mac での確認状況

- 開発者が Chrome でマイク入力、日本語字幕、声量・話速・沈黙の測定を確認。声量の調整後、早口、ゆっくり、凍結・解凍の各演出も実際に発声して確認した。
- PR #7 の実装時に Lint、ビルド、声量 0〜100 の判定、話速・沈黙の境界での表示テストを実施。表示テストは一時的な確認で、リポジトリに自動テストとして保存していない。
- 長時間の負荷、異なるマイクでの判定、明るい背景での白文字の視認性は引き続き検証する。

### 別の Mac で再確認するとき

日本語パックが必要な場合は画面からダウンロードし、Chrome と macOS でマイクの使用を許可する。端末内認識が使えない場合は Chrome のバージョンとエラー詳細を記録する。音量と沈黙は単独でも確認できる。外部認識には自動で切り替えない。

15秒程度話し、字幕の確定と最新行へのスクロールを確認する。表示が固まったらページの自動翻訳をオフにして再読み込みする。5秒以上黙ってから再発声し、解凍と話速の再計測を確認する。停止後に入力値がゼロに戻り、再開始できるかも確認する。

## 2. 実装済みの機能

React、TypeScript、Vite、CSS を使用。Motion は導入済み。設定と依存関係は [package.json](../frontend/package.json) を参照。

| ファイル | 役割 |
|---|---|
| [useMicrophone.ts](../frontend/src/hooks/useMicrophone.ts) | MediaDevices API でマイク取得。Web Audio API で波形から RMS を計算。停止時に測定、音声トラック、AudioContext を解放 |
| [volume.ts](../frontend/src/volume.ts) | 直近0.5秒の平均、声量の5段階判定、沈黙との共通境界 |
| [useSilence.ts](../frontend/src/hooks/useSilence.ts) | 瞬間の入力レベルを使って沈黙を計測。0.1秒単位で表示 |
| [useSpeechRecognition.ts](../frontend/src/hooks/useSpeechRecognition.ts) | Web Speech API の日本語パック確認、導入、認識、再開、停止。確認・導入・認識すべてで processLocally を true に維持 |
| [useSpeechSpeed.ts](../frontend/src/hooks/useSpeechSpeed.ts) | 確定文と途中結果の合計文字数の変化から話速を推定 |
| [App.tsx](../frontend/src/App.tsx)・[App.css](../frontend/src/App.css) | 音声分析と表示を連携。声量の助言を話速の助言より優先 |
| [AnimatedCaption.tsx](../frontend/src/AnimatedCaption.tsx)・[captionScale.ts](../frontend/src/captionScale.ts) | 認識途中の文字に声量を反映。確定後は倍率と色を保持し、最新行へ自動スクロール |
| [LoudEffect.tsx](../frontend/src/LoudEffect.tsx) | 大声時の爆発と集中線 |
| [FastEffect.tsx](../frontend/src/FastEffect.tsx)・[SpeedDrop.tsx](../frontend/src/SpeedDrop.tsx) | チーターの疾走と文字のスピード線。しずくの演出は廃止し、ファイル名のみ残っている |
| [SlowEffect.tsx](../frontend/src/SlowEffect.tsx) | 亀の歩行 |
| [FreezeEffect.tsx](../frontend/src/FreezeEffect.tsx) | 降雪と解凍時の氷の破片 |

音声や認識文は永続保存しない。停止時に字幕と話速の状態を破棄する。練習履歴や結果レポートはまだない。

## 3. 測定基準と検証時の注意点

### 声量

Mac での実測をもとに調整した暫定値。入力バーは RMS × 2 × 100 を四捨五入した瞬間値（上限100）。声量判定には直近0.5秒の平均を使う。物理的な音圧の単位ではない。

| 相対値 | 判定 | 文字サイズ | POP 版の演出 |
|---|---|---|---|
| 2〜4 | かなり小さい | 50% | 白・不透明度10% 🍃 |
| 5〜9 | やや小さい | 75% | グレー・不透明度55% 🍃 |
| 10〜39 | 目安の範囲内 | 100% | 白、縁取り・影なし |
| 40〜59 | やや大きい | 150% | 黄色、軽い振動 💥 |
| 60〜100 | かなり大きい | 200% | 赤、強い振動、爆発・集中線 💥 |

Mac の入力バーの目安は無言0、ささやき5、小声15、普通25、発表40、大きめ70。Windows の参考値は順に0、4、14、35、50、70。端末や距離で変わるため、数値だけで発表能力を評価しない。

絵文字は声量が変わった箇所の文字に付け、同じ種類が続く間は繰り返さない。認識の遅れや漢字変換により、強調した単語と位置がずれる場合がある。

### 話速

発声から5秒間は準備期間。確定文と途中結果から空白・句読点類を除き、最大で直近10秒間の文字数を毎秒更新して1分換算する。急な速度変化には遅れて反応する場合がある。Mac では演出を確認し、話速の境界値は変更していない。

| 文字/分 | 判定 | 最新の字幕の演出 |
|---|---|---|
| 130未満 | かなり遅い | 横幅1.5倍、亀が歩く |
| 130〜169 | やや遅い | 横幅1.2倍 |
| 170〜219 | 目安の範囲内 | 通常 |
| 220〜269 | やや速い | 文字が滑り込み、前傾・スピード線とチーターが出る |
| 270以上 | かなり速い | 強い前傾、横幅80%、残像、チーターの猛ダッシュ |

### 沈黙

瞬間値が2未満で計測開始。1秒で字幕に霜が付き、3秒で凍結・氷柱と話速の一時停止、5秒で降雪。入力が2以上に戻ると沈黙時間をリセットし、凍結していた場合は氷の破片が飛び散る。最初の字幕が出る前は凍結しない。

## 4. 今後の開発とデザイン方針

1. 字幕の表示切り替え。現在は `Transcript` 内で音声認識と話速測定を開始している。非表示時にこれを丸ごと外すと両方止まるため、分析は継続し、字幕の描画だけを切り替える。
2. 練習時間の計測と終了後の結果レポート。停止時に消える値を、どの時点で集計するか設計する。
3. 最後に画面全体の UI を調整する。選択済みの案はホワイト × スカイブルー（背景 #F7FAFF、メイン #4285FF、アクセント #FFD84D）。字幕を主役にし、音量バーを残す。通常字幕は実機確認後に白文字のみへ変更した。
4. 声のトーン・抑揚、口癖検知、字幕スタイル選択、英語対応は未実装の検討候補。録画・再生、表情・目線・姿勢分析は MVP 完成後に検討する。

## 5. 作業再開の手順

プロジェクト全体を開き、未保存の変更と現在のブランチを確認する。

```sh
cd ~/speech-motion
git status -sb
git log -1 --oneline
```

途中の変更がある場合は作業ブランチを確認して続ける。新規作業は作業ツリーがクリーンな状態で、最新の `dev` を起点にする。作業内容とブランチ名を開発者と確認し、承認後に機能別のブランチを作成する。

```sh
git switch dev
git pull --ff-only origin dev
```

起動中の開発サーバーがなければ、プロジェクト直下から以下を実行する。

```sh
cd frontend
npm run dev
```

機能ごとに実機確認、Lint、ビルド、差分確認を行う。コミット・プッシュ・マージは承認後に行う。PR の取り込み先は `dev`。この Mac では PR #7 を GitHub の画面から作成・マージした。`main` は公開用。

### 次回の再開メッセージ

> Speech Motion の開発を再開します。README.md、AGENTS.md、docs/requirements.md、docs/progress.md と現行コード、Git の状態を確認してください。PR #7 で字幕アニメーションを dev に統合済みです。次の候補は字幕の表示・非表示切り替えです。画面全体の UI 調整は最後に行います。まず実装案を説明し、承認を待ってください。
