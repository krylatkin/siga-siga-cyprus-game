# СИГА-СИГА

Static browser game. No runtime framework or backend. Serve the `dist` directory.

## Документация

[Итоговая структура документации и план её развития](ROADMAP.md#итоговая-структура-документации)

- [Состояние проекта и ближайшая задача](PROJECT_STATE.md) · [Начало новой сессии](SESSION_HANDOFF.md)
- [История версий](CHANGELOG.md) · [Дорожная карта](ROADMAP.md) · [Банк идей](IDEAS.md)
- [Дизайн игры, правила и экономика](GAME_DESIGN.md) · [Удобство игры и сценарии проверки](docs/UX.md)
- [План локализации и правила перевода](docs/LOCALIZATION.md)
- [Графика, камера и анимации](docs/GRAPHICS.md) · [Проект онлайн-партии](docs/MULTIPLAYER.md)
- [Формат сохранений v1 и сценарии совместимости](docs/SAVE_FORMAT.md)
- Ревью · [Этап 1 — сохранения v1](docs/reviews/stage-01-save-compatibility.md) · [Этап 2 — запуск интерфейса](docs/reviews/stage-02-browser-bootstrap.md)
- [Архитектура](ARCHITECTURE.md) · [Журнал решений](docs/DECISIONS.md)
- [Разработка и выпуск](DEVELOPMENT.md) · [Как вносить изменения](CONTRIBUTING.md)
- [Карта проекта и тестов](docs/PROJECT_MAP.md) · [Инструкции для агентов](AGENTS.md)

## Project structure

- `dist/engine.js` — standalone rules, state, economy, cards and bot logic. `createGameEngine({random,onEvent,themeConfig})` creates an independent engine with injectable randomness and sound/motion events.
- `dist/game.js` — browser adapter: rendering, controls, storage, sound and animations.
- [dist/bootstrap.js](dist/bootstrap.js) — restores the game and preferences, binds controls and renders the first frame.
- `dist/developer.js` — temporary test copy of a running game; no ordinary save writes, restores snapshot on exit. Use the Test button or Alt+Shift+D.
- `dist/themes.js` — theme labels, venue names, art selection, event text. All economic and game rules are intentionally kept out of this file.
- `dist/style.css` — layout and styling.
- `dist/assets/` — illustrations.
 
Theme configs contain exactly 22 property names in board order. The stable board index is the identity of each property, not the label. Switching themes changes labels and presentation only. The save format remains version 1 and adds an optional `skin` field. Existing logs retain the historic names. The themed illustrations are generic, not venue photographs.
 
Run `npm run check` and `npm test` before deploying. Tests use Node's VM to simulate gameplay, startup and theme switching. They do not replace a real browser UI test.

- `dist/mobile.js` and `dist/mobile.css` — responsive board camera, zoom, mobile panels and action dock. The viewport never changes the game state.

The engine can be run in Node without DOM or storage, and the same test suite checks the browser adapter. Save schema version remains 1.
