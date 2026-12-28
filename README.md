# СИГА-СИГА 2.1 · в разработке

Локальная браузерная игра без игрового сервера. Для разработки и сборки установи Node.js 22.12+ и выполни команды из корня проекта.

```bash
npm ci
npm run dev
```

Команда `npm run build` создаёт статическую версию в `build/`. Для проверки запусти `npm run test:build` и открой игру по [инструкции для сборки](DEVELOPMENT.md#сборка-и-проверка). **Исходники находятся в `src/`.**

## Главное меню

В окне «Новая игра» раскрой «Правила партии». Можно сохранить до трёх наборов и вернуться к Classic. Набор определяет правила при создании партии.

В «Настройки → Звук» выбери «Звуки острова». Фон изначально выключен. Автоматический режим воспроизводит дождь в ненастье, сверчков ясной ночью и прибой в остальное время. Громкость настраивается отдельно. При скрытии вкладки фон останавливается.

На старте выбери «Новая игра» или «Продолжить». Пока открыто меню, боты и автоход ждут. В окне новой партии можно вернуться назад без замены сохранения. На телефоне вкладка «Поле» возвращает к доске из списка игроков, активов и истории.

В меню открой «Настройки». В разделе «Игра» выбери язык, скорость ботов и режим автохода. «Графика» управляет полем и сопровождением фишки при увеличении. В разделе «Звук» можно прослушать профиль и настроить громкость. «Анимации» позволяют отдельно выключить игровые эффекты и движение гавани в 2D. В разделе «Графика» выбери цвет кубиков и время суток. По умолчанию каждые три раунда освещение меняется от утра к дню, закату и ночи.

Нажми на участок, чтобы увидеть владельца, ставки аренды и доступные действия. В панели «Игроки» полоски показывают собранные группы. Раскрой «Капитал», чтобы узнать, как считается место игрока.

В 2D и 2.5D наведи курсор на участок для быстрого просмотра. Выбери имя в списке «Все владения», чтобы выделить имущество игрока. Кнопка ⛶ над доской открывает полный экран. Увеличенное поле можно перетаскивать мышью или пальцем.

## Графика

Над полем и в настройках доступны Classic, 2D, 2.5D и прототип [3D](docs/GRAPHICS.md). Для 3D нужен WebGL 2. В настройках графики выбери время суток и качество 3D. На медленных устройствах попробуй экономный режим. При первом выборе загружается модуль с объёмными клетками, фишками и физикой кубиков. В 2.5D поле наклонено, а в центре острова видны террасы с виллами и пирс. В режиме 2D берег и фишки анимированы, а названия клеток отображаются на выбранном языке. Чтобы остановить декоративное движение, выбери «Без анимации». При первом запуске используется Classic. Режим запоминается на устройстве отдельно от партии и темы.

## Темп игры

В новой партии и в правилах доступны Русский, English и Ελληνικά. По умолчанию игра учитывает язык браузера. Выбор сохраняется на устройстве.

Открой «⚙ Настройки» через меню или над панелью хода на компьютере. Здесь можно ускорить или выключить анимации, выбрать звуки и настроить скорость ботов. «Турбо» пропускает анимации автоматических действий.

Пробел и Enter бросают кубики или передают ход. В диалогах, полях ввода и на кнопках сохраняется обычное управление клавиатурой.

- «Быстрый ход» автоматизирует обычные броски и передачу хода. Решения остаются за игроком.
- «Автопилот» доверяет выбранного игрока боту, включая ставки, сделки, залог и банкротство. Выбери игрока и нажми «Готово».
- «Стоп» или Escape отменяет следующие автоматические действия. Уже начатый ход завершается. После перезагрузки и в новой партии управление снова ручное.

## Документация

[Итоговая структура документации и план её развития](ROADMAP.md#итоговая-структура-документации)

- [Состояние проекта и ближайшая задача](PROJECT_STATE.md) · [Начало новой сессии](SESSION_HANDOFF.md)
- [История версий](CHANGELOG.md) · [Дорожная карта](ROADMAP.md) · [Банк идей](IDEAS.md)
- [Дизайн игры, правила и экономика](GAME_DESIGN.md) · [Удобство игры и сценарии проверки](docs/UX.md)
- [План локализации и правила перевода](docs/LOCALIZATION.md)
- [Графика, камера и анимации](docs/GRAPHICS.md) · [Проект онлайн-партии](docs/MULTIPLAYER.md)
- [Формат сохранений v1 и сценарии совместимости](docs/SAVE_FORMAT.md)
- Ревью · [Этап 1 — сохранения v1](docs/reviews/stage-01-save-compatibility.md) · [Этап 2 — запуск интерфейса](docs/reviews/stage-02-browser-bootstrap.md) · [Этап 3 — сборка](docs/reviews/stage-03-vite-typescript.md) · [Этап 8 — панель хода](docs/reviews/stage-08-react-turn-panel.md)
- [Архитектура](ARCHITECTURE.md) · [Журнал решений](docs/DECISIONS.md)
- [Разработка и выпуск](DEVELOPMENT.md) · [Как вносить изменения](CONTRIBUTING.md)
- [Запуск тестов](docs/TESTING.md) · [Карта проекта и тестов](docs/PROJECT_MAP.md) · [Инструкции для агентов](AGENTS.md)

## Project structure

- `src/engine.mjs` — standalone rules, state, economy, cards and bot logic. `createGameEngine({random,onEvent,themeConfig})` creates an independent engine with injectable randomness and sound/motion events.
- `src/engine/random.mts` handles dice rolls and deck shuffling. `src/engine-browser.mjs` connects the engine to Classic.
- `src/game.js` — browser adapter: rendering, controls, storage, sound and animations.
- [src/bootstrap.js](src/bootstrap.js) — restores the game and preferences, binds controls and renders the first frame.
- `src/developer.js` — temporary test copy of a running game; no ordinary save writes, restores snapshot on exit. Use the Test button or Alt+Shift+D.
- `src/themes.js` — theme labels, venue names, art selection, event text. All economic and game rules are intentionally kept out of this file.
- `src/style.css` — layout and styling.
- `src/assets/` — illustrations.
 
Theme configs contain exactly 22 property names in board order. The stable board index is the identity of each property, not the label. Switching themes changes labels and presentation only. The save format remains version 1 and adds an optional `skin` field. Existing logs retain the historic names. The themed illustrations are generic, not venue photographs.
 
- `src/mobile.js` and `src/mobile.css` — responsive board camera, zoom, mobile panels and action dock. The viewport never changes the game state.

The engine can be run in Node without DOM or storage, and the same test suite checks the browser adapter. Save schema version remains 1.
