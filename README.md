# Live Visual AI

## アプリ概要
授業やプレゼンテーションの音声をAIで分析し、
内容をリアルタイムで図解・可視化するWebアプリ。

## 目的
- 聴講者の理解を深める
- 視覚的に分かりやすく情報を伝える
- アニメーションやユーモアによって興味を引き出す

## 主要機能
- リアルタイム音声認識
- AIによる内容分析・図解生成
- アニメーション演出
- 重要な発言の強調表示
- スマートフォンへの表示
- プロジェクターへの表示
- 表示モードの切り替え

## 技術スタック（暫定）
- Frontend: React / TypeScript / Vite
- Backend: Node.js / Express / TypeScript
- Animation: Framer Motion
- Communication: WebSocket
- AI: Gemini API
- Diagram: React Flow / Dagre
- Speech Recognition: Web Speech API
- Database: 未定

## ディレクトリ構成（予定）
- frontend/：画面・UI・アニメーション
- backend/：AI・音声認識・API処理
- docs/：要件定義・設計書
- README.md：プロジェクト概要
- AGENTS.md：AI開発ルール
- .gitignore：Git管理対象外の設定

## 開発方針
- 機能単位でモジュールを分割する
- 小規模な実装から段階的に開発する
- 初期開発ではアニメーション演出を優先する
- 未承認の機能追加や設計変更は禁止する
- AIによる開発はAGENTS.mdに従う

## 開発状況
企画・設計段階
