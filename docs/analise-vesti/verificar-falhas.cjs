// Reproduções isoladas do código original. DOM e armazenamento são substitutos
// locais de teste; este script não automatiza um navegador nem acessa contas.
// Uso: node docs/analise-vesti/verificar-falhas.cjs
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const source = fs.readFileSync(path.join(root, 'src/app.js'), 'utf8');
const results = [];
const initial = source.slice(source.indexOf("let activeFilter="), source.indexOf('function toast('));

function corruptCase(name, data, expression, expected) {
  const context = {
    localStorage: { getItem: key => Object.hasOwn(data, key) ? data[key] : null },
    toast: () => {},
  };
  let error;
  try { vm.runInNewContext(initial + '\n' + expression, context); }
  catch (e) { error = e; }
  assert(error && expected.test(error.message), `${name}: falha esperada não observada`);
  results.push({ name, status: 'FALHA_REPRODUZIDA', message: error.message });
}
corruptCase('vestiLooks com JSON inválido', { vestiLooks: '{' }, '', /JSON|property|position/i);
corruptCase('vestiWardrobe com objeto em vez de array', { vestiWardrobe: '{}' }, 'wardrobe.filter(()=>true)', /filter/);
corruptCase('vestiLooks com null', { vestiLooks: 'null' }, 'savedLooks.length', /null/);

// Executa o callback de cadastro original com uma escrita que lança erro de quota.
const formHandler = source.slice(source.indexOf("$('#item-form').addEventListener('submit'"), source.indexOf('function renderWardrobe()'));
const messages = [];
let handler, closed = false, reset = false;
const values = {
  '#item-name': {value: 'Peça sintética de teste'},
  '#item-category': {value: 'Parte de cima'},
  '#item-color': {value: 'azul'},
  '#item-preview-color': {value: '#385987'},
  '#item-style': {value: 'Casual'}, '#item-season': {value: 'Todas'},
  '#item-photo': {files: []},
  '#item-form': {addEventListener: (event, fn) => { handler = fn; }},
};
const context = {
  localStorage: {
    getItem: () => null,
    setItem: () => { throw new Error('QuotaExceededError simulado'); },
  },
  $: key => values[key],
  crypto: {randomUUID: () => 'id-sintetico'},
  toast: message => messages.push(message),
  renderWardrobe: () => {},
  dialog: {close: () => { closed = true; }},
};
vm.runInNewContext(initial + '\n' + formHandler, context);
handler({preventDefault() {}, target: {reset() { reset = true; }}});
assert(closed && reset);
assert(messages.some(x => x.includes('cheio')) && messages.some(x => x.includes('Peça adicionada')));
assert.equal(vm.runInNewContext('wardrobe.length', context), 1);
results.push({name: 'Cadastro após erro de quota', status: 'FALHA_REPRODUZIDA_COM_QUOTA_SIMULADA', messages, closed, reset, inMemoryItems: 1, persistedItems: 0});

// O handler original de looks inclui os objetos completos, inclusive foto.
const lookSource = source.slice(source.indexOf("$('#save-combination').onclick="), source.indexOf('// Weather:'));
const photo = 'data:image/jpeg;base64,' + 'A'.repeat(100000);
let serialized;
const button = {};
const lookContext = {
  $: key => key === '#save-combination' ? button : {value: key === '#try-top' ? 'id-sintetico' : ''},
  wardrobe: [{id: 'id-sintetico', name: 'Peça sintética', category: 'Parte de cima', photo}],
  savedLooks: [],
  localStorage: {setItem: (key, value) => { serialized = value; }},
  toast() {}, renderLooks() {}, navigate() {},
};
vm.runInNewContext(lookSource, lookContext);
button.onclick(); button.onclick();
const saved = JSON.parse(serialized);
assert.equal(saved[0].items[0].photo, photo);
assert.equal(saved[1].items[0].photo, photo);
results.push({name: 'Duplicação de foto em looks', status: 'COMPORTAMENTO_CONFIRMADO_COM_DADOS_SINTETICOS', syntheticPhotoCharacters: photo.length, looks: saved.length, savedLooksCharacters: serialized.length});
console.log(JSON.stringify({sourceCommit: require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(), method: 'trechos originais em Node vm; DOM e armazenamento simulados explicitamente', results}, null, 2));
