'use strict';

try {
  engine.restore(JSON.parse(localStorage.getItem(key)), localStorage.getItem('siga-skin') || 'classic');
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
$('#dialog').addEventListener('cancel', e => {
  if (!engine.state) e.preventDefault();
});
$('#dialog').addEventListener('close', () => {
  $('#dialog').classList.remove('setup-dialog');
  scheduleBot();
});

initSound();
render();
if (!engine.state) setup();
