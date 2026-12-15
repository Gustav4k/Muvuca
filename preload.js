const { contextBridge, ipcRenderer } = require('electron');

const chamar = canal => arg => ipcRenderer.invoke(canal, arg);
contextBridge.exposeInMainWorld('hub', {
  olhar: chamar('olhar'), trocarPasta: chamar('trocar-pasta'), arrumar: chamar('arrumar'), excluirCopia: chamar('excluir-copia'), desfazer: chamar('desfazer'),
  historico: chamar('historico'), abrirPasta: chamar('abrir-pasta'),
  novidade: chamar('novidade'), baixar: chamar('baixar'), versao: chamar('versao'), tema: chamar('tema'),
});
