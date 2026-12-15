// base.js traz a aparência (temas, fontes, animações), vinda do GH Hub. Aqui fica o que é da Muvuca.
const CATS = {
  Imagens: ['#f08a5d', 'Fraunces'], Vídeos: ['#c9a0dc', 'Bebas Neue'], Músicas: ['#8ec6a0', 'Unbounded'], Documentos: ['#f2c14e', 'Lora'],
  Programas: ['#8db8d8', 'JetBrains Mono'], Compactados: ['#d3a878', 'Syne'], Cópias: ['#e8786f', 'Caveat'], Outros: ['#cfc6ad', 'Space Grotesk'],
};
const FILTROS = [['tudo', 'Tudo', () => true], ['copias', 'Cópias', i => i.copiaDe], ['antigos', 'Instaladores velhos', i => i.antigo], ['grandes', 'Grandes', i => i.grande]];
const LIMITE = 200; // shortcut: mostra os 200 maiores de cada filtro; paginar se um dia fizer falta

let aba = 'bagunca', varredura = null, lotes = [], filtro = 'tudo', ocupado = false, novo = null;
const fora = new Set(); // nomes que o usuário desmarcou

const tamanho = b => b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024)} KB` : b < 1073741824 ? `${(b / 1048576).toFixed(1)} MB` : `${(b / 1073741824).toFixed(2)} GB`;
const mensagem = e => e.message.replace(/^Error invoking remote method '[\w-]+': (Error: )?/, '');
const marcados = () => (varredura?.itens || []).filter(i => !fora.has(i.nome));

function titular() {
  const n = varredura?.itens.length;
  const frase = aba === 'aparencia' ? 'Do seu *jeito.*'
    : aba === 'historico' ? (lotes.length ? 'Mudou de ideia? *Desfaça.*' : 'Nada para *desfazer.*')
    : !varredura ? 'Farejando a *muvuca…*'
    : n ? `${n} ${n > 1 ? 'arquivos' : 'arquivo'} *${n > 1 ? 'soltos' : 'solto'}.*` : 'Tudo no *lugar.*';
  $('titulo').replaceChildren(...frase.split('*').map((t, i) => i % 2 ? el('em', t) : t));
}

// Um bloco por tipo: clicar tira ou devolve o tipo inteiro da arrumação.
function blocos() {
  return Object.entries(CATS).flatMap(([cat, [cor, fonte]]) => {
    const itens = varredura.itens.filter(i => i.cat === cat);
    if (!itens.length) return [];
    const ligados = itens.filter(i => !fora.has(i.nome)).length;
    const b = botao('', () => { for (const i of itens) ligados ? fora.add(i.nome) : fora.delete(i.nome); desenhar(true); }, 'cartao bloco');
    b.style.setProperty('--cor', cor);
    b.setAttribute('aria-pressed', ligados > 0);
    const numero = el('strong', itens.length);
    numero.style.fontFamily = `'${fonte}'`;
    const nome = el('span', cat);
    nome.style.fontFamily = `'${fonte}'`;
    b.append(numero, nome, el('small', `${tamanho(itens.reduce((s, i) => s + i.tam, 0))}${ligados < itens.length ? ` · ${ligados} marcados` : ''}`));
    return [b];
  });
}

function linha(i) {
  const li = el('label', '', 'cartao arquivo'), caixa = el('input'), info = el('div', '', 'info'), nome = el('b', i.nome);
  Object.assign(caixa, { type: 'checkbox', checked: !fora.has(i.nome), onchange: () => { caixa.checked ? fora.delete(i.nome) : fora.add(i.nome); $('categorias').replaceChildren(...blocos()); atualizarTopo(); } });
  nome.title = i.nome;
  const detalhe = [tamanho(i.tam), new Date(i.data).toLocaleDateString('pt-BR'), i.copiaDe ? `igual a ${i.copiaDe}` : i.antigo ? 'instalador velho' : ''].filter(Boolean).join(' · ');
  const d = el('small', detalhe);
  d.title = detalhe;
  info.append(nome, d);
  li.style.setProperty('--cor', CATS[i.cat][0]);
  li.title = `${i.nome}\n${detalhe} → ${i.cat}`;
  li.append(caixa, info, el('span', '→ ' + i.cat, 'destino'));
  if (i.copiaDe) li.append(botao('Excluir cópia', () => excluirCopia(i.nome), 'acao excluir'));
  return li;
}

function cartaoLote(l) {
  const li = el('article', '', 'cartao lote'), info = el('div', '', 'info'), d = el('details');
  info.append(el('h2', `${l.total} arquivo(s) arrumados`), el('small', `${new Date(l.id).toLocaleString('pt-BR')} · ${l.pasta}`));
  d.append(el('summary', 'Ver quais'), el('pre', l.nomes.join('\n') + (l.total > l.nomes.length ? `\n… e mais ${l.total - l.nomes.length}` : '')));
  li.append(info, botao('Desfazer', () => desfazer(l.id), 'forte acao'), d);
  return li;
}

function vazio(titulo, texto) {
  const a = el('article', '', 'cartao vazio'), img = Object.assign(el('img'), { src: 'icons/muvuca.png', alt: '', width: 96, height: 96 });
  a.append(img, el('h2', titulo), el('small', texto));
  return a;
}

function desenhar(quieto) {
  const lista = $('lista'), bagunca = aba === 'bagunca';
  revelador.disconnect();
  lista.hidden = aba === 'aparencia';
  $('aparencia').hidden = aba !== 'aparencia';
  $('lateral').hidden = $('filtros').hidden = !bagunca || !varredura?.itens.length;
  if (bagunca && varredura?.itens.length) {
    $('categorias').replaceChildren(...blocos());
    $('filtros').replaceChildren(...FILTROS.map(([id, texto, vale]) => {
      const b = botao(`${texto} ${varredura.itens.filter(vale).length}`, () => { filtro = id; desenhar(true); });
      b.setAttribute('aria-pressed', filtro === id);
      return b;
    }));
  }
  if (bagunca) {
    const vistos = varredura?.itens.filter(FILTROS.find(f => f[0] === filtro)[2]);
    lista.replaceChildren(...(!varredura ? Array.from({ length: 6 }, () => el('div', '', 'esqueleto'))
      : vistos.length ? [...vistos.slice(0, LIMITE).map(linha), ...(vistos.length > LIMITE ? [el('p', `Mostrando os ${LIMITE} maiores de ${vistos.length}. Os outros seguem marcados pelos blocos acima.`, 'mais')] : [])]
      : [vazio(varredura.itens.length ? 'Nada neste filtro' : 'Pasta arrumada', varredura.itens.length ? 'Escolha outro filtro acima.' : 'Não há arquivos soltos. Subpastas não são mexidas.')]));
  } else if (aba === 'historico') {
    lista.replaceChildren(...(lotes.length ? lotes.map(cartaoLote) : [vazio('Sem histórico', 'Cada arrumação aparece aqui, com o botão de desfazer.')]));
  }
  if (!quieto && anim() === 'completa' && prefs.revelar === 'sim') lista.querySelectorAll('.cartao').forEach(c => { c.classList.add('oculto'); revelador.observe(c); });
  atualizarTopo();
}

function atualizarTopo() {
  titular();
  const n = marcados().length;
  $('conta').textContent = varredura?.itens.length || '';
  $('arrumar').hidden = aba !== 'bagunca' || !varredura?.itens.length;
  $('arrumar').textContent = `Arrumar ${n} ${n === 1 ? 'arquivo' : 'arquivos'}`;
  $('arrumar').disabled = ocupado || !n;
  $('pergunta').textContent = n ? 'Guardar nas pastas? Arrumar não apaga nada.' : 'Marque ao menos um arquivo.';
  $('trocar').hidden = $('recarregar').hidden = aba !== 'bagunca';
  $('trocar').disabled = $('recarregar').disabled = ocupado;
  document.querySelectorAll('.acao').forEach(b => b.disabled = ocupado);
  $('carregando').hidden = !ocupado;
}

// Trava só os botões que mexem em arquivo; o resto da tela continua livre.
async function operar(texto, fn) {
  if (ocupado) return;
  ocupado = true; status(texto); atualizarTopo();
  try { status(await fn() || ''); } catch (e) { status(mensagem(e)); varredura ||= { itens: [] }; }
  ocupado = false; desenhar(true);
}

const usar = r => { varredura = r; fora.clear(); return r.erro ? `Essa pasta não dá: ${r.erro}.` : r.pasta; };
const olhar = () => operar('Olhando os arquivos e comparando cópias…', async () => {
  varredura = null; desenhar();
  return usar(await window.hub.olhar());
});
const trocarPasta = () => operar('Escolha a pasta…', async () => {
  const r = await window.hub.trocarPasta();
  if (!r) return varredura?.pasta;
  if (!r.itens) return `Essa pasta não dá: ${r.erro}.`;
  return usar(r);
});
const arrumar = () => operar('Arrumando…', async () => {
  const r = await window.hub.arrumar(marcados().map(i => i.nome));
  if (!r) return varredura.pasta;
  usar(await window.hub.olhar());
  lotes = await window.hub.historico();
  return r.falhas.length ? `${r.movidos} movidos; ficaram ${r.falhas.length}: ${r.falhas.join(' · ')}` : `${r.movidos} arquivo(s) arrumados. Dá para desfazer no Histórico.`;
});
const desfazer = id => operar('Devolvendo os arquivos…', async () => {
  const r = await window.hub.desfazer(id);
  lotes = await window.hub.historico();
  usar(await window.hub.olhar());
  return r.falhas.length ? `${r.voltaram} voltaram; ${r.falhas.join(' · ')}` : `${r.voltaram} arquivo(s) de volta ao lugar.`;
});

// Tira só a linha excluída, para não perder o que o usuário já desmarcou.
const excluirCopia = nome => operar('Excluindo a cópia…', async () => {
  if (!await window.hub.excluirCopia(nome)) return varredura.pasta;
  varredura.itens = varredura.itens.filter(i => i.nome !== nome);
  fora.delete(nome);
  return `"${nome}" foi para a Lixeira.`;
});

function trocar(nova) {
  if (nova === aba) return;
  aba = nova;
  document.querySelectorAll('nav button').forEach(b => b.dataset.ver === nova ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  pilula();
  if (!ocupado) status(nova === 'bagunca' ? varredura?.pasta || '' : '');
  $('rolagem').scrollTo({ top: 0, behavior: 'instant' });
  desenhar();
  const painel = $(nova === 'aparencia' ? 'aparencia' : 'lista');
  painel.classList.remove('entra'); void painel.offsetWidth; painel.classList.add('entra');
}

// ---------- Atualizações do próprio app ----------
async function consultar() {
  const r = await window.hub.novidade(), minha = await window.hub.versao();
  const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  $('versoes').textContent = r.falhou ? `Instalada: ${minha}\nNão achei versão publicada às ${hora}.`
    : `Instalada: ${minha}\nPublicada: ${r.versao}\nVerificado às ${hora}: ${r.nova ? 'há versão nova' : 'você está em dia'}.`;
  if (!r.falhou) novo = r.nova ? r : null;
  $('baixar').hidden = !novo;
  if (novo && $('avisos').dataset.versao !== novo.versao) {
    const a = el('div', '', 'aviso'), corpo = el('div'), d = el('details');
    corpo.append(el('h2', `Muvuca ${novo.versao} disponível`), el('small', 'Baixe o Muvuca-Setup.exe na página da release e abra para atualizar.'));
    d.append(el('summary', 'O que mudou'), el('pre', limpa(novo.notas)));
    a.append(corpo, botao('Abrir no GitHub', () => window.hub.baixar(), 'forte'), d);
    $('avisos').dataset.versao = novo.versao;
    $('avisos').replaceChildren(a);
  }
  return r;
}

async function verificarAgora() {
  const b = $('verificar');
  b.disabled = true; b.textContent = 'Verificando…';
  const r = await consultar();
  status(r.falhou ? 'Não consegui verificar.' : r.nova ? `Muvuca ${r.versao} disponível.` : 'A Muvuca está em dia.');
  b.disabled = false; b.textContent = 'Verificar agora';
}

let relogio;
function automatico(ligado) {
  localStorage.setItem('auto', ligado ? 'sim' : 'nao');
  $('auto').setAttribute('aria-pressed', ligado);
  clearInterval(relogio);
  if (!ligado) return;
  consultar();
  relogio = setInterval(consultar, 60 * 1000);
}

// ---------- Início ----------
document.querySelectorAll('nav button').forEach(b => b.onclick = () => trocar(b.dataset.ver));
$('recarregar').onclick = olhar;
$('trocar').onclick = trocarPasta;
$('arrumar').onclick = arrumar;
window.hub.versao().then(v => $('versao').textContent = 'v' + v);
window.hub.historico().then(h => { lotes = h; });
new ResizeObserver(pilula).observe(document.querySelector('nav'));
montarAparencia();
aplicar();
olhar();
automatico(localStorage.getItem('auto') !== 'nao');
