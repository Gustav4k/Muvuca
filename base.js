// Gerado por design/gerar.js a partir do GH Hub.
const $ = id => document.getElementById(id);
const el = (tag, texto, classe) => Object.assign(document.createElement(tag), { textContent: texto ?? '', className: classe ?? '' });
const botao = (texto, fn, classe) => Object.assign(el('button', texto, classe), { onclick: fn });
const limpa = notas => notas.replace(/^#+\s*|\*\*|`/gm, '');
const status = texto => { $('status').textContent = texto; $('status').title = texto; };

// ---------- Aparência ----------
const FONTES = ['Manrope', 'Inter', 'Space Grotesk', 'Syne', 'Unbounded', 'Fraunces', 'Lora', 'Bebas Neue', 'Caveat', 'JetBrains Mono', 'Atkinson'];
const CORES = ['#0a1f8f', '#7a1f5c', '#0f6b4f', '#8a3b12', '#4b2fb0', '#1f1f1f'];
const PADRAO = { tema: 'light', fundo: 'tinta', cor: CORES[0], fTitulo: 'JetBrains Mono', fTexto: 'JetBrains Mono', tamanho: '1', raio: '0px', esp: '16px', layout: 'cards', anim: 'completa', foco: 'sim', tilt: 'sim', revelar: 'sim' };
const OPCOES = [
  ['tema', 'Tema', [['system', 'Do Windows'], ['light', 'Claro'], ['dark', 'Escuro']]],
  ['fundo', 'Fundo', [['tinta', 'Azul-piscina'], ['ameixa', 'Vinho'], ['floresta', 'Oliva'], ['carvao', 'Grafite']]],
  ['fTitulo', 'Fonte dos títulos', FONTES.map(f => [f, f])],
  ['fTexto', 'Fonte do texto', FONTES.map(f => [f, f])],
  ['tamanho', 'Tamanho', [['0.9', 'Pequeno'], ['1', 'Normal'], ['1.12', 'Grande'], ['1.25', 'Enorme']]],
  ['raio', 'Cantos', [['0px', 'Retos'], ['8px', 'Suaves'], ['14px', 'Redondos'], ['24px', 'Bem redondos']]],
  ['esp', 'Espaçamento', [['8px', 'Compacto'], ['14px', 'Normal'], ['22px', 'Folgado']]],
  ['layout', 'Disposição', [['cards', 'Ícones'], ['lista', 'Detalhes']]],
  ['anim', 'Animações', [['completa', 'Completas'], ['suave', 'Suaves'], ['nenhuma', 'Nenhuma']]],
  ['foco', 'Luz no cursor', [['sim', 'Ligada'], ['nao', 'Desligada']]],
  ['tilt', 'Cartões que inclinam', [['sim', 'Ligado'], ['nao', 'Desligado']]],
  ['revelar', 'Revelar ao rolar', [['sim', 'Ligado'], ['nao', 'Desligado']]],
];
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
let prefs = { ...PADRAO };
try { Object.assign(prefs, JSON.parse(localStorage.getItem('muvuca-retro'))); } catch { /* preferência corrompida: fica o padrão */ }

const anim = () => reduzido.matches && prefs.anim === 'completa' ? 'suave' : prefs.anim;

// Texto escuro ou branco em cima da cor escolhida, o que der mais contraste.
function textoSobre(hex) {
  const [r, g, b] = [1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b > .18 ? '#120d0a' : '#fff';
}

function aplicar() {
  const r = document.documentElement, s = r.style;
  s.setProperty('--acento', prefs.cor);
  s.setProperty('--sobre', textoSobre(prefs.cor));
  s.setProperty('--f-titulo', `'${prefs.fTitulo}'`);
  s.setProperty('--f-texto', `'${prefs.fTexto}'`);
  s.setProperty('--raio', prefs.raio);
  s.setProperty('--esp', prefs.esp);
  document.body.style.zoom = prefs.tamanho;
  document.body.style.height = `${100 / prefs.tamanho}vh`;
  Object.assign(r.dataset, { layout: prefs.layout, anim: anim(), foco: prefs.foco, revelar: prefs.revelar, fundo: prefs.fundo });
  localStorage.setItem('muvuca-retro', JSON.stringify(prefs));
  window.hub.tema(prefs.tema);
  $('aparencia').querySelectorAll('[data-chave]').forEach(b => b.setAttribute('aria-pressed', prefs[b.dataset.chave] === b.dataset.valor));

}

const mudar = (chave, valor) => { prefs[chave] = valor; aplicar(); };

function montarAparencia() {
  const grupo = titulo => { const f = el('fieldset', '', /Fonte|Cor/.test(titulo) ? 'largo' : ''); f.append(el('legend', titulo)); $('aparencia').append(f); return f; };
  const opcao = (chave, valor, texto, classe) => {
    const b = botao(texto, () => mudar(chave, valor), classe);
    Object.assign(b.dataset, { chave, valor });
    return b;
  };
  const atualizacoes = grupo('Atualizações');
  atualizacoes.className = 'largo';
  atualizacoes.append(
    Object.assign(el('p', 'Ainda não verificado'), { id: 'versoes' }),
    Object.assign(botao('Verificar agora', () => verificarAgora(), 'forte'), { id: 'verificar' }),
    Object.assign(botao('Verificar sozinho a cada minuto', () => automatico($('auto').getAttribute('aria-pressed') !== 'true')), { id: 'auto' }),
    Object.assign(botao('Baixar a nova versão', () => window.hub.baixar()), { id: 'baixar', hidden: true }));
  const cores = grupo('Cor de destaque');
  for (const c of CORES) {
    const b = opcao('cor', c, '', 'cor');
    b.style.background = c; b.setAttribute('aria-label', 'Cor ' + c);
    cores.append(b);
  }
  const livre = Object.assign(el('input'), { type: 'color', value: prefs.cor, oninput: e => mudar('cor', e.target.value) });
  livre.setAttribute('aria-label', 'Outra cor');
  cores.append(livre);
  for (const [chave, titulo, itens] of OPCOES) {
    const f = grupo(titulo);
    for (const [valor, texto] of itens) {
      const b = opcao(chave, valor, texto);
      if (chave === 'fTitulo' || chave === 'fTexto') b.style.fontFamily = `'${valor}'`;
      f.append(b);
    }
  }
  $('aparencia').append(Object.assign(botao('Restaurar padrão', () => { prefs = { ...PADRAO }; livre.value = prefs.cor; aplicar(); }), { id: 'restaurar' }));
}

const revelador = new IntersectionObserver(entradas => {
  entradas.filter(e => e.isIntersecting).forEach((e, i) => {
    e.target.style.transitionDelay = `${Math.min(i, 8) * 45}ms`;
    e.target.classList.remove('oculto');
    // o atraso é só da entrada; se ficasse, o tilt responderia atrasado
    setTimeout(() => e.target.style.transitionDelay = '', 800);
    revelador.unobserve(e.target);
  });
}, { root: $('rolagem') });

function pilula() {
  const b = document.querySelector('nav [aria-current]');
  Object.assign($('pilula').style, { width: `${b.offsetWidth}px`, transform: `translateX(${b.offsetLeft}px)` });
}

// ---------- Cursor: luz e inclinação ----------
let quadro, ponteiro, inclinado;
const endireitar = () => { if (inclinado) inclinado.style.transform = ''; inclinado = null; };
addEventListener('pointermove', e => {
  ponteiro = e;
  quadro ||= requestAnimationFrame(() => {
    quadro = 0;
    const { clientX: x, clientY: y, target } = ponteiro, z = +prefs.tamanho;
    $('foco').classList.add('ativo');
    $('foco').style.transform = `translate(${x / z}px, ${y / z}px)`;
    const c = target.closest?.('.cartao');
    if (inclinado !== c) endireitar();
    if (!c || ponteiro.pointerType !== 'mouse') return;
    const r = c.getBoundingClientRect(), px = (x - r.left) / r.width, py = (y - r.top) / r.height;
    c.style.setProperty('--mx', `${px * 100}%`);
    c.style.setProperty('--my', `${py * 100}%`);
    if (prefs.tilt !== 'sim' || anim() !== 'completa' || (prefs.layout !== 'cards' && !c.classList.contains('bloco'))) return;
    inclinado = c;
    c.style.transform = `perspective(700px) rotateX(${(.5 - py) * 5}deg) rotateY(${(px - .5) * 5}deg) translateY(-3px)`;
  });
});
document.documentElement.addEventListener('pointerleave', () => { $('foco').classList.remove('ativo'); endireitar(); });

$('rolagem').addEventListener('scroll', () => {
  const y = $('rolagem').scrollTop;
  $('topo').classList.toggle('preso', y > 8);
  $('subir').classList.toggle('visivel', y > 200);
}, { passive: true });
$('subir').onclick = () => $('rolagem').scrollTo({ top: 0 });
reduzido.addEventListener('change', aplicar);
