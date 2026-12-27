'use strict';

try {
  session.restore();
} catch {}
try {
  soundEffects.enabled = localStorage.getItem('siga-sound') !== 'off';
} catch {}

$('#menuBtn').onclick = event => openMenu(event.currentTarget);
$('#newBtn').onclick = event => setup(event.currentTarget);
$('#themeSelect').innerHTML = themeOptions();
$('#themeSelect').onchange = () => {
  if (!switchTheme($('#themeSelect').value)) $('#themeSelect').value = engine.skin;
};
$('#rulesBtn').onclick = event => { if (!busy) showGameDialog({ kind: 'rules' }, event.currentTarget); };
$('#manageBtn').onclick = event => { if (!busy && !actingBot()) openManage(event.currentTarget); };
dialog.addEventListener('cancel', e => {
  if (returnToMenu) {
    e.preventDefault();
    openMenu();
  } else if (!engine.state) e.preventDefault();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  dialog.classList.remove('setup-dialog', 'settings-dialog', 'menu-dialog');
  clearDialogContent();
  restoreDialogFocus();
  session.syncBot();
});

onLanguageChange(() => {
  for (const option of $('#themeSelect').options) option.textContent = themeText(option.value, 'label');
  paintSound();
  if (!busy) render();
});

initSound();
initControls();
render();
openMenu();
