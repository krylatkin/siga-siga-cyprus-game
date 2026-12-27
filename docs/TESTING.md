# Проверка Сига-Сига

Для чистого окружения используй Node.js 24 LTS и `npm ci`. Из корня репозитория запусти:

```bash
npm run check
npm run typecheck
npm test
npm run build
npm run test:build
git diff --check
```

## Отдельные сценарии

| Что проверить | Команда |
| --- | --- |
| Команды, отказ без записи, очередь долгов и тестовая партия | `npm run test:unit` |
| Только команды аукциона | `npm run test:unit -- -t auction` |
| Движок без браузера | `node --experimental-strip-types tests/engine.mjs` |
| Партии v1 | `node --experimental-vm-modules tests/save-v1.mjs` |
| Настройки и автоход в сборке | `node --experimental-vm-modules tests/play-controls.mjs --dir build` |
| Смена языка в сборке | `node --experimental-vm-modules tests/localization-browser.mjs --dir build` |
| Симуляции ботов | `node --experimental-vm-modules tests/test-siga-v2.mjs` |

`npm test` включает Vitest и прежние сценарии Node. Для воспроизведения симуляции сохрани начальное значение генератора 20261225 и порядок всех 12 партий. Порог теста — завершение минимум 11 партий в пределах 20 000 действий на каждую. Долгую партию следует анализировать отдельно.

## Проверка выпуска

Раздавай по HTTP только [готовую сборку](../DEVELOPMENT.md#сборка-и-проверка). Используй отдельный профиль браузера и копии [снимков v1](../tests/fixtures/v1/). Проверь на широком экране и с сенсорным управлением создание партии, смену темы и языка, автоход и остановку, аукцион и ставку бота. Полный список сценариев приведён в [карте проекта](PROJECT_MAP.md).
