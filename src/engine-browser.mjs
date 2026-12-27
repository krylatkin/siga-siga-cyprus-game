import { createGameEngine } from './engine.mjs';
import { createLocalSession } from './session/local-session.mts';
import { mountEventLog } from './ui/mountEventLog.tsx';
import { mountPlayersPanel } from './ui/mountPlayersPanel.tsx';
import { mountTurnPanel } from './ui/mountTurnPanel.tsx';
import { mountGameDialogs } from './ui/mountGameDialogs.tsx';
import { playerTokens, tokenAppearance } from './ui/PlayerToken.tsx';
import { i18n, translate } from './i18n/index.mts';
import { russianThemes } from './i18n/resources.mts';
import { formatMoney } from './i18n/format.mts';
import { cardText, cellName, themeText } from './i18n/presentation.mts';
import { eventText, reasonText } from './i18n/eventText.mts';
import { initPageLanguage } from './i18n/chrome.mts';

// The deferred Classic adapter consumes these exports as globals.
globalThis.createGameEngine = createGameEngine;
globalThis.createLocalSession = createLocalSession;
globalThis.mountEventLog = mountEventLog;
globalThis.mountPlayersPanel = mountPlayersPanel;
globalThis.mountTurnPanel = mountTurnPanel;
globalThis.mountGameDialogs = mountGameDialogs;
globalThis.playerTokens = playerTokens;
globalThis.tokenAppearance = tokenAppearance;

globalThis.translate = translate;
globalThis.russianThemes = russianThemes;
globalThis.formatMoney = formatMoney;
globalThis.themeText = themeText;
globalThis.cellName = cellName;
globalThis.cardText = cardText;
globalThis.eventText = eventText;
globalThis.reasonText = reasonText;
globalThis.onLanguageChange = listener => i18n.on('languageChanged', listener);
initPageLanguage(document);
