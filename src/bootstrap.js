'use strict';

try {
  session.restore(engine.restore);
} catch {}
try {
  soundOn = localStorage.getItem('siga-sound') !== 'off';
} catch {}

$('#newBtn').onclick = setup;
$('#themeSelect').innerHTML = themeOptions();
$('#themeSelect').onchange = () => {
  if (!switchTheme($('#themeSelect').value)) $('#themeSelect').value = engine.skin;
};
$('#rulesBtn').onclick = () => { if (!busy) rules(); };
$('#manageBtn').onclick = () => { if (!busy && !actingBot()) openManage(); };
const dialog = $('#dialog');
dialog.addEventListener('cancel', e => {
  if (!engine.state) e.preventDefault();
});
dialog.addEventListener('close', () => {
  if (!dialog.open) dialog.classList.remove('setup-dialog');
  session.syncBot();
});

initSound();
session.refresh();
if (!engine.state) setup();
