const { app, BrowserWindow, ipcMain, dialog, nativeTheme, shell } = require('electron');
const fs = require('fs'), path = require('path');
const { aindaIguais, varrer, arrumar, desfazer, recusar, maisNova, tagDaUrl } = require('./core');

const REPO = 'Gustav4k/Muvuca';
let janela, achados = [], ocupado = false;

const arquivo = nome => path.join(app.getPath('userData'), nome);
const ler = (nome, padrao) => { try { return JSON.parse(fs.readFileSync(arquivo(nome), 'utf8')); } catch { return padrao; } };
const gravar = (nome, valor) => fs.writeFileSync(arquivo(nome), JSON.stringify(valor));
const pasta = () => ler('pasta.json', null) || app.getPath('downloads');
const seguranca = p => recusar(p, app.getPath('home'), [process.env.SystemRoot, process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.ProgramData, process.env.APPDATA, process.env.LOCALAPPDATA]);

async function olhar() {
  const p = pasta(), motivo = seguranca(p);
  if (motivo) return { pasta: p, itens: [], erro: motivo };
  achados = await varrer(p);
  return { pasta: p, itens: achados };
}

async function trocarPasta() {
  const r = await dialog.showOpenDialog(janela, { properties: ['openDirectory'], defaultPath: pasta() });
  if (r.canceled) return null;
  const motivo = seguranca(r.filePaths[0]);
  if (motivo) return { erro: motivo };
  gravar('pasta.json', r.filePaths[0]);
  return olhar();
}

// Uma operação de cada vez: duas mexendo nos mesmos arquivos se atropelariam.
const sozinha = fn => async (_, arg) => {
  if (ocupado) throw new Error('espere a operação atual terminar');
  ocupado = true;
  try { return await fn(arg); } finally { ocupado = false; }
};

// A tela só manda nomes; valem os que a última varredura achou.
ipcMain.handle('arrumar', sozinha(async nomes => {
  const alvos = achados.filter(i => nomes.includes(i.nome)), p = pasta();
  if (!alvos.length) return null;
  const r = await dialog.showMessageBox(janela, {
    type: 'question', buttons: ['Arrumar', 'Cancelar'], defaultId: 1, cancelId: 1,
    message: `Mover ${alvos.length} arquivo(s) para subpastas?`,
    detail: `Dentro de ${p}.\nNada é apagado e dá para desfazer no Histórico.`,
  });
  if (r.response !== 0) return null;
  const historico = ler('historico.json', []), id = Date.now();
  const lote = await arrumar(p, alvos, parcial => gravar('historico.json', [{ id, ...parcial }, ...historico]));
  return { movidos: lote.movidos.length, falhas: lote.falhas, id };
}));

ipcMain.handle('desfazer', sozinha(async id => {
  const historico = ler('historico.json', []), lote = historico.find(l => l.id === id);
  if (!lote) return null;
  const { falhas, restam } = await desfazer(lote);
  gravar('historico.json', historico.flatMap(l => l.id !== id ? [l] : restam.length ? [{ ...l, movidos: restam }] : []));
  return { voltaram: lote.movidos.length - restam.length, falhas };
}));

// Só uma cópia que a varredura achou, e só enquanto o original continua lá. Vai para a Lixeira.
ipcMain.handle('excluir-copia', sozinha(async nome => {
  const alvo = achados.find(i => i.nome === nome && i.copiaDe), p = pasta();
  if (!alvo) return null;
  if (!await aindaIguais(p, alvo.nome, alvo.copiaDe)) throw new Error('os dois arquivos não são mais iguais; use "Olhar de novo"');
  const r = await dialog.showMessageBox(janela, {
    type: 'warning', buttons: ['Mandar para a Lixeira', 'Cancelar'], defaultId: 1, cancelId: 1,
    message: `Excluir "${alvo.nome}"?`,
    detail: `É uma cópia idêntica de "${alvo.copiaDe}", que continua na pasta.\nDá para recuperar pela Lixeira do Windows.`,
  });
  if (r.response !== 0) return null;
  await shell.trashItem(path.join(p, alvo.nome));
  achados = achados.filter(i => i !== alvo);
  return alvo.nome;
}));

ipcMain.handle('olhar', sozinha(olhar));
ipcMain.handle('trocar-pasta', sozinha(trocarPasta));
ipcMain.handle('historico', () => ler('historico.json', []).map(l => ({ id: l.id, pasta: l.pasta, total: l.movidos.length, nomes: l.movidos.slice(0, 40).map(m => path.basename(m.de)) })));
ipcMain.handle('abrir-pasta', () => { shell.openPath(pasta()); });

// latest.json do repositório; sem ele, a última release. Nenhum dos dois conta no limite da API.
ipcMain.handle('novidade', async () => {
  let tag = null, notas = '';
  try {
    const r = await fetch(`https://raw.githubusercontent.com/${REPO}/main/latest.json?t=${Date.now()}`, { signal: AbortSignal.timeout(15000) });
    if (r.ok) { const j = await r.json(); if (/^v?\d+(\.\d+)*$/.test(j.tag_name)) { tag = j.tag_name; notas = String(j.body || ''); } }
  } catch { /* sem rede ou json inválido */ }
  if (!tag) tag = await fetch(`https://github.com/${REPO}/releases/latest`, { method: 'HEAD', signal: AbortSignal.timeout(15000) }).then(r => r.ok ? tagDaUrl(r.url) : null).catch(() => null);
  if (!tag) return { falhou: true };
  return { versao: tag.replace(/^v/, ''), nova: maisNova(tag, app.getVersion()), notas };
});
ipcMain.handle('baixar', () => shell.openExternal(`https://github.com/${REPO}/releases/latest`));
ipcMain.handle('versao', () => app.getVersion());
ipcMain.handle('tema', (_, t) => { if (['system', 'light', 'dark'].includes(t)) nativeTheme.themeSource = t; });

const cores = () => ({ color: '#00000000', symbolColor: '#ffffff' });
app.setAppUserModelId('io.github.gustav4k.muvuca');
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });

app.whenReady().then(() => {
  janela = new BrowserWindow({
    icon: path.join(__dirname, 'icons', 'muvuca.png'), width: 1100, height: 780, minWidth: 720, minHeight: 480, autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#123c3c' : '#3a8f8f',
    titleBarStyle: 'hidden', titleBarOverlay: { ...cores(), height: 34 },
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  nativeTheme.on('updated', () => janela.isDestroyed() || janela.setTitleBarOverlay(cores()));
  janela.loadFile(path.join(__dirname, 'index.html'));
});
app.on('window-all-closed', () => app.quit());
