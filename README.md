# Muvuca

Arruma a pasta Downloads (ou outra que você escolher) no Windows.

- Separa os arquivos soltos em subpastas por tipo, mostrando antes o que vai mudar. Dá para **desfazer**.
- Acha cópias idênticas e instaladores velhos. Cada cópia pode ir para a Lixeira, uma a uma; o original fica.
- Arrumar nunca apaga nem sobrescreve arquivos. Subpastas, atalhos e downloads pela metade ficam onde estão.
- Temas, cores, fontes e animações à escolha.

Baixe o `Muvuca-Setup.exe` na [última release](https://github.com/Gustav4k/Muvuca/releases/latest). Ele instala o app e cria os atalhos. Não é assinado, então o Windows pode mostrar um aviso na primeira vez.

## Desenvolvimento

```
npm install
npm test
npm start
npm run dist
```

`base.js` e `styles.css` são gerados por `node design/gerar.js`, que lê o [GH Hub](https://github.com/Gustav4k/GHHub) numa pasta vizinha `../GHHub`.

Código sob licença MIT. As fontes em `fonts/` são distribuídas sob a SIL Open Font License.
