const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { aindaIguais, categoria, ignorar, varrer, arrumar, desfazer, recusar, maisNova } = require('./core');

assert.strictEqual(categoria('Foto.JPG'), 'Imagens');
assert.strictEqual(categoria('sem-extensao'), 'Outros');
assert(ignorar('video.mp4.crdownload') && ignorar('desktop.ini') && ignorar('Jogo.lnk'));
assert(maisNova('v0.2.0', '0.1.9'));

(async () => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'muvuca-teste-'));
  const antes = new Date(Date.now() - 100 * 86400000);
  const criar = (nome, conteudo, data = antes) => { const a = path.join(pasta, nome); fs.writeFileSync(a, conteudo); fs.utimesSync(a, data, data); };
  criar('foto.png', 'abc');
  criar('foto (1).png', 'abc', new Date(antes.getTime() + 1000));
  criar('outra.png', 'xyz');
  criar('setup.exe', 'instalador');
  criar('baixando.zip', 'agora', new Date());
  fs.mkdirSync(path.join(pasta, 'Imagens'));
  fs.writeFileSync(path.join(pasta, 'Imagens', 'outra.png'), 'ja estava aqui');

  const itens = await varrer(pasta);
  const de = nome => itens.find(i => i.nome === nome);
  assert.strictEqual(de('foto (1).png').copiaDe, 'foto.png');
  assert.strictEqual(de('outra.png').cat, 'Imagens'); // mesmo tamanho, conteúdo diferente
  assert(de('setup.exe').antigo);
  assert(!de('baixando.zip'));

  assert(await aindaIguais(pasta, 'foto (1).png', 'foto.png'));
  assert(!await aindaIguais(pasta, 'outra.png', 'foto.png'));
  assert(!await aindaIguais(pasta, 'foto.png', 'foto.png')); // nunca o próprio arquivo
  assert(!await aindaIguais(pasta, 'foto (1).png', 'sumiu.png')); // sem o original, não apaga a cópia

  const lote = await arrumar(pasta, itens);
  assert.strictEqual(lote.movidos.length, 4);
  assert.strictEqual(fs.readFileSync(path.join(pasta, 'Imagens', 'outra.png'), 'utf8'), 'ja estava aqui'); // nada sobrescrito
  assert.strictEqual(fs.readFileSync(path.join(pasta, 'Imagens', 'outra (2).png'), 'utf8'), 'xyz');

  criar('setup.exe', 'novo download');
  const volta = await desfazer(lote);
  assert.deepStrictEqual(volta.falhas, []);
  assert.strictEqual(fs.readFileSync(path.join(pasta, 'setup.exe'), 'utf8'), 'novo download');
  assert.strictEqual(fs.readFileSync(path.join(pasta, 'setup (2).exe'), 'utf8'), 'instalador');
  assert(!fs.existsSync(path.join(pasta, 'Programas'))); // pasta criada e esvaziada some
  assert(fs.existsSync(path.join(pasta, 'Imagens', 'outra.png'))); // a que já existia fica

  assert(recusar('C:\\', os.homedir(), []));
  assert(recusar(os.homedir(), os.homedir(), []));
  assert(recusar('C:\\Windows\\System32', os.homedir(), ['C:\\Windows']));
  assert(recusar(__dirname, os.homedir(), [])); // tem package.json
  assert.strictEqual(recusar(pasta, os.homedir(), ['C:\\Windows']), null);
  fs.rmSync(pasta, { recursive: true, force: true });
  console.log('ok');
})();
