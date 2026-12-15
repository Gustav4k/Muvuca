// Lógica sem Electron, para o test.js rodar com o Node puro. Regra da casa: mover sim, apagar e sobrescrever nunca.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const CATEGORIAS = {
  Imagens: 'jpg jpeg png gif webp bmp svg heic avif tif tiff ico psd',
  Vídeos: 'mp4 mkv mov avi webm wmv flv m4v ts',
  Músicas: 'mp3 wav flac ogg m4a aac opus wma',
  Documentos: 'pdf doc docx xls xlsx ppt pptx txt md csv odt ods odp rtf epub json xml html',
  Programas: 'exe msi msix msixbundle appx apk xapk dmg deb bat jar',
  Compactados: 'zip rar 7z tar gz xz bz2 iso img',
};
const COPIAS = 'Cópias', OUTROS = 'Outros';
const DIA = 86400000, ANTIGO = 90 * DIA, GRANDE = 500 * 1024 * 1024;

const categoria = nome => {
  const ext = path.extname(nome).slice(1).toLowerCase();
  return Object.keys(CATEGORIAS).find(c => CATEGORIAS[c].split(' ').includes(ext)) || OUTROS;
};
// atalhos, arquivos do sistema e downloads pela metade ficam onde estão
const ignorar = nome => /^\.|^(desktop\.ini|thumbs\.db)$|\.(lnk|url|crdownload|part|partial|tmp|download|opdownload)$/i.test(nome);

const hashDe = arquivo => new Promise((ok, erro) => {
  const h = crypto.createHash('sha256');
  fs.createReadStream(arquivo).on('error', erro).on('data', d => h.update(d)).on('end', () => ok(h.digest('hex')));
});

// Só os arquivos soltos da pasta: subpastas não são abertas nem movidas.
async function varrer(pasta, agora = Date.now()) {
  const itens = [];
  for (const d of await fs.promises.readdir(pasta, { withFileTypes: true })) {
    if (!d.isFile() || ignorar(d.name)) continue;
    const s = await fs.promises.stat(path.join(pasta, d.name)).catch(() => null);
    if (!s || agora - s.mtimeMs < 2 * 60000) continue; // mexido agora há pouco: pode estar baixando
    const cat = categoria(d.name);
    itens.push({ nome: d.name, tam: s.size, data: s.mtimeMs, cat, grande: s.size >= GRANDE, antigo: cat === 'Programas' && agora - s.mtimeMs > ANTIGO });
  }
  // cópia = mesmo tamanho e mesmo conteúdo; fica a mais antiga, de nome mais curto
  const porTamanho = new Map();
  for (const i of itens) if (i.tam) porTamanho.set(i.tam, [...porTamanho.get(i.tam) || [], i]);
  for (const grupo of porTamanho.values()) {
    if (grupo.length < 2) continue;
    const originais = new Map();
    for (const i of grupo.sort((a, b) => a.data - b.data || a.nome.length - b.nome.length)) {
      const h = await hashDe(path.join(pasta, i.nome)).catch(() => null);
      if (!h) continue;
      if (originais.has(h)) Object.assign(i, { cat: COPIAS, copiaDe: originais.get(h) });
      else originais.set(h, i.nome);
    }
  }
  return itens.sort((a, b) => b.tam - a.tam);
}

// Confere de novo na hora de excluir: o arquivo pode ter mudado desde a varredura.
async function aindaIguais(pasta, copia, original) {
  const [a, b] = [copia, original].map(n => path.join(pasta, path.basename(n)));
  if (a.toLowerCase() === b.toLowerCase()) return false;
  try { return (await hashDe(a)) === (await hashDe(b)); } catch { return false; }
}

// "foto.png" ocupada vira "foto (2).png"
function nomeLivre(pasta, nome) {
  const ext = path.extname(nome), base = nome.slice(0, nome.length - ext.length);
  let destino = path.join(pasta, nome);
  for (let n = 2; fs.existsSync(destino); n++) destino = path.join(pasta, `${base} (${n})${ext}`);
  return destino;
}

// registrar() é chamado depois de cada arquivo, para o histórico sobreviver a uma queda no meio.
async function arrumar(pasta, itens, registrar = () => {}) {
  const lote = { pasta, movidos: [], criadas: [], falhas: [] };
  for (const { nome, cat } of itens) {
    const de = path.join(pasta, path.basename(nome)), destino = path.join(pasta, cat);
    try {
      if (!fs.existsSync(destino)) { fs.mkdirSync(destino); lote.criadas.push(destino); }
      const para = nomeLivre(destino, path.basename(nome));
      await fs.promises.rename(de, para);
      lote.movidos.push({ de, para });
      registrar(lote);
    } catch (e) { lote.falhas.push(`${nome}: ${e.code === 'EBUSY' || e.code === 'EPERM' ? 'está em uso' : e.message}`); }
  }
  return lote;
}

// Devolve cada arquivo ao lugar; se já existe outro com o nome antigo, volta como "nome (2)".
async function desfazer(lote) {
  const falhas = [], restam = [];
  for (const m of [...lote.movidos].reverse()) {
    try { await fs.promises.rename(m.para, nomeLivre(path.dirname(m.de), path.basename(m.de))); }
    catch (e) { falhas.push(`${path.basename(m.para)}: ${e.code === 'ENOENT' ? 'não está mais lá' : e.message}`); restam.push(m); }
  }
  for (const d of lote.criadas) try { fs.rmdirSync(d); } catch { /* ainda tem coisa dentro: fica */ }
  return { falhas, restam };
}

// Recusa raiz de disco, a pasta do usuário, pastas do Windows e pastas de projeto.
function recusar(pasta, casa, sistema) {
  const p = path.resolve(pasta).toLowerCase(), igual = q => q && p === path.resolve(q).toLowerCase();
  if (p === path.parse(p).root.toLowerCase()) return 'a raiz do disco não pode ser arrumada';
  if (igual(casa)) return 'escolha uma pasta dentro da sua pasta de usuário, não ela inteira';
  if (sistema.some(s => s && (igual(s) || p.startsWith(path.resolve(s).toLowerCase() + path.sep)))) return 'pastas do Windows e de programas não podem ser arrumadas';
  if (['.git', 'package.json'].some(f => fs.existsSync(path.join(pasta, f)))) return 'essa pasta é um projeto; mover os arquivos quebraria o projeto';
  return null;
}

function maisNova(a, b) {
  const x = a.replace(/^v/, '').split('.').map(Number), y = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  }
  return false;
}
const tagDaUrl = url => url.match(/\/releases\/tag\/(v?\d[\w.-]*)$/)?.[1] || null;

module.exports = { aindaIguais, categoria, ignorar, varrer, nomeLivre, arrumar, desfazer, recusar, maisNova, tagDaUrl, COPIAS };
