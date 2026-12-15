// Monta base.js a partir do GH Hub (mesmos temas, fontes e efeitos). O visual é próprio: design/estilo.css.
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), hub = path.join(raiz, '..', 'GHHub');
const ler = a => fs.readFileSync(path.join(hub, a), 'utf8').replace(/\r\n/g, '\n');
const corte = (s, de, ate) => {
  const i = s.indexOf(de), f = ate ? s.indexOf(ate, i) : s.length;
  if (i < 0 || f < 0) throw new Error('não achei: ' + de);
  return s.slice(i, f);
};
const troca = (s, a, b) => { if (!s.includes(a)) throw new Error('não achei: ' + a); return s.split(a).join(b); };

const js = ler('app.js');
let base = [
  corte(js, 'const $ = id', '// ---------- Listas'),
  corte(js, 'const revelador', 'const FRASES'),
  corte(js, 'function pilula()', 'const ESPERA'),
  corte(js, '// ---------- Cursor', '// ---------- Início'),
  corte(js, "$('rolagem').addEventListener", "document.querySelectorAll('nav button')"),
  "reduzido.addEventListener('change', aplicar);\n",
].join('');
base = troca(base, "const CORES = ['#c8f04b', '#ff7a4d', '#6ea8ff', '#ff6fa5', '#b79cff', '#4be3b0'];", "const CORES = ['#0a1f8f', '#7a1f5c', '#0f6b4f', '#8a3b12', '#4b2fb0', '#1f1f1f'];");
base = troca(base, "tema: 'dark'", "tema: 'light'");
base = troca(base, "fTitulo: 'Syne', fTexto: 'Manrope'", "fTitulo: 'JetBrains Mono', fTexto: 'JetBrains Mono'");
base = troca(base, "raio: '24px'", "raio: '0px'");
base = troca(base, "['cards', 'Mosaico'], ['lista', 'Lista']", "['cards', 'Ícones'], ['lista', 'Detalhes']");
base = troca(base, 'aparencia3', 'muvuca-retro');
base = troca(base, "[['tinta', 'Tinta'], ['ameixa', 'Ameixa'], ['floresta', 'Floresta'], ['carvao', 'Carvão']]", "[['tinta', 'Azul-piscina'], ['ameixa', 'Vinho'], ['floresta', 'Oliva'], ['carvao', 'Grafite']]");
// as pastas inclinam em qualquer disposição; os arquivos, só no modo de ícones
base = troca(base, "prefs.layout !== 'cards') return;", "(prefs.layout !== 'cards' && !c.classList.contains('bloco'))) return;");
const atualizacoes = corte(base, '  atualizacoes.append(', "  const cores = grupo('Cor de destaque');");
base = troca(base, atualizacoes, `  atualizacoes.append(
    Object.assign(el('p', 'Ainda não verificado'), { id: 'versoes' }),
    Object.assign(botao('Verificar agora', () => verificarAgora(), 'forte'), { id: 'verificar' }),
    Object.assign(botao('Verificar sozinho a cada minuto', () => automatico($('auto').getAttribute('aria-pressed') !== 'true')), { id: 'auto' }),
    Object.assign(botao('Baixar a nova versão', () => window.hub.baixar()), { id: 'baixar', hidden: true }));
`);
fs.writeFileSync(path.join(raiz, 'base.js'), '// Gerado por design/gerar.js a partir do GH Hub.\n' + base);

const fontes = corte(ler('styles.css'), '@font-face', ':root');
fs.writeFileSync(path.join(raiz, 'styles.css'), fontes + fs.readFileSync(path.join(__dirname, 'estilo.css'), 'utf8').replace(/url\(fonts/g, 'url(fonts'));
console.log('base.js e styles.css gerados');
