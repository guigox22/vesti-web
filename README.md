# Vesti Web — versão 0.7.0

Protótipo web responsivo com foco no provador 3D e na personalização híbrida.

## Looks completos (0.7.0)

1. Monte uma combinação no **Provador**, usando peças do armário e/ou as opções manuais de cabelo, roupas, calçados e acessórios.
2. Clique em **Salvar look** no início do provador ou **Salvar look completo** ao final. Informe um nome e, se desejar, uma data planejada.
3. Na aba **Looks**, clique em **Vestir look** para recuperar o avatar, silhueta, altura visual, pose, cabelo, modelos e cores das roupas, calçados e acessórios. A tela inicial também recebe a aparência recuperada.
4. As peças selecionadas são cópias históricas, identificadas como **(salvo)** no provador. Podem ser retiradas ou substituídas por peças atuais sem alterar o look original. Salvar outra vez cria uma nova cópia. A configuração padrão do personagem somente muda no armazenamento se o usuário clicar em **Salvar personagem**.

O snapshot `appearance.version = 1` guarda `modelRevision` (Vesti Avatar 01 v05), preset, shape, height, animation, configuração manual e configuração efetiva de geometria, cores e acessórios. A aparência efetiva é recalculada e conferida com a cópia histórica antes de anunciar uma restauração completa. Os dados de fotos continuam centralizados por `photoId`, inclusive se a roupa original for editada ou excluída. Um look pode conter apenas a personalização manual do avatar, sem peças cadastradas.

A versão do documento IndexedDB continua 1: a propriedade `appearance` é opcional, sem apagar ou migração destrutiva dos dados. Looks antigos permanecem disponíveis como **Somente peças (antigo)**: a configuração do personagem que nunca foi registrada não pode ser recuperada. O botão **Experimentar peças** usa a seleção histórica com os ajustes atuais. Snapshots com versões/modelos incompatíveis recebem o aviso equivalente, sem tornar o armário indisponível. Ao modificar a geometria/tag/material dos GLBs, é necessário versionar `MODEL_REVISION` e definir compatibilidade explícita. A posição da câmera e arquivos GLB importados não fazem parte do snapshot.

Verificação: testes automatizados verificam os dois presets, aparência efetiva e manual, fotos históricas, edição/exclusão, looks sem peças, versão incompatível, falha de quota e conflitos. No Chromium mobile (390 × 844), com IndexedDB e WebGL reais, o look recuperado após edição/exclusão e recarga foi comparado aos dois visualizadores originais: malhas visíveis, materiais/cores, pose dos ossos e escala iguais. Foi testado também o salvamento de uma cópia após excluir o look de origem, a recuperação parcial de look antigo e a preservação da configuração padrão. Google e clima foram substituídos por respostas de teste; falta verificar em aparelhos físicos.

## Tela inicial imersiva (0.6.1)
- Paisagem em toda a área visível, com personagem centralizado e câmera ajustada pela dimensão real do modelo.
- Navegação flutuante com seis atalhos, disponível no desktop e no celular, sem sidebar.
- Clima e conta no cenário; o botão do clima leva às sugestões e aos compromissos abaixo da primeira tela.
- Mantém o provador, o armário, os looks, a agenda e os amigos. Não modifica os assets dos avatares nem o formato de armazenamento.
- A imagem estática de fallback continua disponível se WebGL estiver indisponível; o personagem personalizável exige WebGL.
- Verificação em Chromium com WebGL e GLBs reais: 1440×900, 390×844, 320×568 e 844×390; enquadramento dos dois avatares, proporções, centralização, navegação, conta, acesso ao clima e fluxo de peças/looks. Clima e Google foram simulados, fontes e módulos CDN substituídos por recursos locais; aparelhos físicos ainda precisam de validação.

## Avatar Vesti 01 — versão 0.5
- Apenas dois personagens integrados: **Vesti Avatar 01 · Masculino** (base de 1,80 m) e **Vesti Avatar 01 · Feminino** (adaptação de proporções, 1,68 m). Os antigos Casual Walker, Hiker e manequim procedural foram removidos do provador.
- Os dois têm 23 ossos e peças independentes. Alterar o penteado, roupa ou calçado troca malhas 3D; as cores também podem ser personalizadas.
- Cabelo: curto modelado, raspado, topete, ondulado, longo e rabo de cavalo. O masculino mantém também o cabelo curto original texturizado.
- Roupas: camiseta, polo, moletom, jeans, chino, bermuda. Calçados: botas, tênis casual e tênis esportivo. Acessórios: óculos, relógio, colar, boné e mochila (podem ser combinados).
- Selecione **Salvar personagem** para persistir as configurações individuais de ambos os avatares neste navegador. Os dados da versão anterior são migrados; um modelo vinculado do armário tem prioridade sobre a geometria e a cor manuais.
- Modelos editáveis em `modelagem/vesti_avatar_01.blend` e `modelagem/vesti_avatar_01_feminino.blend`. Os GLBs em `src/assets/` têm texturas incorporadas. Visibilidade dos grupos é controlada pelo app, a partir dos extras `vesti_variant_slot` e `vesti_variant`.
- Geometria de base adaptada de Realistic Human — Mint, indicado como CC0 no protótipo Vesti: https://mint.gg/free-3d-models/realistic-human . Novas peças e cabelos são modelagens próprias do protótipo.
- Limites: modelos semirrealistas, feminino derivado da base do masculino, sem simulação física de tecido/cabelo, dedos individuais ou expressões faciais. Combinações podem exigir ajustes de encaixe. O formato das roupas do armário não é gerado a partir de fotos.
- O tema escuro, o login Google, o catálogo e a importação de GLB pessoal continuam disponíveis. Os modelos pessoais importados não usam os seletores modulares do Vesti.

## Executar
Use um navegador moderno com internet (Three.js e addons por CDN). Execute um servidor local na raiz do repositório:

```bash
python -m http.server 8000 --bind 127.0.0.1
```
Acesse `http://localhost:8000`.

## Implementado nesta versão
- Interface web responsiva para desktop e celular.
- Cena 3D com Three.js: iluminação, câmera orbital, zoom e dois avatares Vesti modulares.
- Importação de avatar pessoal em `.glb` com texturas incorporadas.
- Controles de proporção, altura visual, pose dos braços e customização de peças dos avatares Vesti.
- Upload local de fotos de referência (prévia local, sem transmissão).
- Cadastro e edição de peças com categoria, cor, estilo, estação, foto e vínculo opcional a um equivalente 3D.
- Persistência local versionada de armário, looks, fotos e configurações dos avatares via IndexedDB (com migração de localStorage).
- Seleção de roupas, calçados, agasalhos e acessórios do armário com troca de geometria 3D compatível nos dois avatares; looks guardam a seleção histórica de peças e as configurações manual e efetiva do avatar.
- Consulta de clima Open-Meteo com localização opcional e fallback São Paulo.
- Login de perfil com Google Identity Services, condicionado a configurar um OAuth Client ID público.
- Telas de agenda e amigos preparadas, ainda sem backend.

## Vínculo entre armário e provador 3D (0.6.0 / FIX-05)

1. Abra **Meu guarda-roupa** e cadastre uma peça ou clique em **Editar** em uma peça existente. A foto existente é preservada se não escolher outra.
2. Escolha **Modelo 3D aproximado** de acordo com a categoria e ajuste a cor de prévia. Salve a peça.
3. Clique em **Experimentar** no cartão ou escolha a peça no provador. O modelo e a cor vinculados entram nos dois visualizadores do avatar Vesti ativo. Ao selecionar o outro avatar, as mesmas peças são reaplicadas usando suas malhas correspondentes.
4. Para recuperar os ajustes manuais, retire a seleção do armário. Os controles bloqueados durante a seleção são liberados. Acessórios podem ser combinados, com uma geometria por tipo.
5. **Salvar look** guarda as peças selecionadas, incluindo agasalho e acessórios, com as referências à representação 3D na cópia histórica. Desde a versão 0.7.0, também guarda a configuração completa do avatar.

A versão do documento IndexedDB continua 1. Registros anteriores sem vínculo são válidos e permanecem disponíveis; não é preciso recadastrar fotos ou roupas. O vínculo novo é opcional e validado por categoria. Os dados e configurações manuais de cada avatar permanecem separados dos ajustes temporários do provador.

**Limites:** peça sem equivalente não troca nem recolore uma geometria alheia. O moletom vinculado substitui a parte de cima (ainda não há camadas). Acessórios mantêm a cor original de sua malha. O catálogo usa os modelos existentes, não reconstrói estampas, cortes ou caimento a partir da foto. Modelos GLB importados e a prévia estática não exibem essas variantes do armário.

Os testes de vínculo verificam as geometrias de ambos os GLBs, compatibilidade por categoria, prioridade e restauração das preferências manuais, agasalhos, acessórios, edição, fotos, looks e abertura de documentos 0.5.2 sem perda de dados.

Verificação de integração: Chromium headless em viewport de celular (390 × 844), com WebGL ativo e GLBs reais, conferiu a visibilidade das malhas nos dois visualizadores (camiseta/polo, moletom e tênis esportivo), edição da peça antiga sem perda da foto, acessórios, restauração dos controles manuais, salvamento do look e recarga. Clima, Google e CDN foram substituídos por recursos locais/de teste; ainda é necessário validar a aparência e o desempenho em celulares físicos.

## Persistência e recuperação local (0.5.2)

Esta etapa corrige FIX-01, FIX-02 e FIX-03 da investigação, e parte da migração local proposta. A base continua sendo a versão 0.5 com os dois avatares modulares.

- **Migração não destrutiva:** na primeira abertura, as chaves antigas `vestiWardrobe`, `vestiLooks` e `vestiAvatarSettings` são lidas e convertidas para um documento versionado no IndexedDB (`vesti-local`). A migração é atômica, preserva as customizações masculina e feminina, recupera os registros reconhecíveis e sinaliza os inválidos. As chaves antigas não são apagadas nem alteradas; registros irrecuperáveis continuam disponíveis no backup original. Só ocorre uma migração inicial, não sincronização com versões antigas do app.
- **Gravação confirmada:** adicionar/excluir peças, salvar/excluir looks e salvar configurações de avatar só atualiza o estado confirmado e anuncia sucesso após a transação do IndexedDB concluir. Falhas de gravação mantêm o formulário aberto, entradas e foto, estado anterior e possibilidade de tentar novamente. Armazenamento indisponível deixa os dados legados recuperáveis em modo leitura.
- **Fotos centralizadas:** uma imagem raster é armazenada uma vez na coleção de fotos do novo documento; peças e looks referenciam o identificador. Compartilhar a mesma imagem não cria outra cópia. Looks preservam os metadados históricos mesmo se a peça for excluída; a referência mantém a foto até não haver mais peças/looks que a utilizem. As cópias antigas ainda podem existir no backup de localStorage.
- **Concorrência:** gravações usam revisão esperada; outra aba não pode sobrescrever uma versão mais recente silenciosamente. Em conflito, recarregar o Vesti antes de salvar novamente.
- **Exportar backup:** no guarda-roupa, exporte um JSON local com a base confirmada disponível e os valores legados originais, inclusive JSON danificado. Guarde-o em segurança, pois pode conter fotos. A reimportação automática e uma opção explícita para remover backup legado ainda são pendentes; não apague o armazenamento do navegador sem guardar o backup. A exclusão no catálogo novo não apaga o backup antigo.
- **Limites:** o armazenamento permanece neste navegador/origem e não sincroniza com outros dispositivos, não é separado por conta Google e está sujeito a políticas de quota, privacidade e limpeza do navegador. A importação do arquivo GLB pessoal não é persistida; o botão de salvar não anuncia que salvou um GLB importado. A versão 0.7.0 restaura looks completos usando os avatares Vesti compatíveis; a simulação de camadas e o GLB importado não são persistidos. Backend e ajustes corporais individuais por avatar permanecem etapas futuras.

### Testar armazenamento

```bash
npm ci
npm test
python tests/check_vesti.py
```

Os testes de armazenamento usam `fake-indexeddb` somente no ambiente de testes, para migração/normalização, fotos duplicadas, histórico, transações abortadas, quota simulada, recarga e conflitos entre abas. O aplicativo publicado não depende de Node/NPM para funcionar.

A verificação de integração foi executada em Chromium headless com viewport mobile, IndexedDB real e fallback estático (WebGL desativado): migração de JSON inválido sem alterar as chaves legadas, erro de quota simulado que preserva o formulário e a foto, nova tentativa, deduplicação, dois looks após reload, troca e persistência de cabelo do avatar feminino, tentativa de exclusão com erro e exportação do backup. Nenhum erro de execução JavaScript nessa sequência. Clima e Google foram substituídos por respostas de teste; não é validação de um aparelho físico ou dessas integrações externas.

## Limitações / o que não está conectado
- Geração automática de avatar a partir de fotos: não ativada. MetaPerson oferece criação a partir de selfie e exportação GLB, mas integração empresarial/iframe/API depende de credenciais e plano elegível. Nunca inserir client secret no navegador.
- A importação de GLB mostra o avatar, mas controles de corpo/pele não modificam automaticamente modelos externos; isso requer rig/blendshapes compatíveis e mapeamento.
- As roupas cadastradas podem usar equivalentes 3D moduláveis existentes. Reproduzir cada peça específica requer assets 3D (GLB/GLTF), rigging/skin weights ou garment fitting, tamanhos e compatibilidade com o avatar. Uma foto 2D não se transforma automaticamente em roupa 3D fiel.
- O login Google identifica e exibe o perfil apenas no navegador. Não cria uma sessão autenticada no servidor, nem sincroniza o armário entre dispositivos.
- A leitura do Google Calendar, sincronização, convites sociais e compartilhamento ainda não estão conectados.
- Dados são locais neste protótipo e não sincronizam entre dispositivos.

## Arquitetura recomendada para produto
- Frontend: React + TypeScript + Vite ou Next.js; Three.js para renderização GLB.
- Avatar: MetaPerson/Avatar SDK como candidato para geração por foto. Confirmar termos, retenção de imagens, licença comercial e custo antes de contratar. Alternativa: fluxo próprio de criação/modelagem.
- Roupa 3D: produção/ajuste de peças em CLO3D e exportação GLB/GLTF; CLO documenta exportação de tecido/material em GLTF/GLB. Criar biblioteca de peças por tamanho e rig.
- Backend: Supabase Auth + PostgreSQL + Storage com RLS em todas as tabelas expostas; ou Firebase.
- Agenda: Google Calendar API com OAuth 2.0 e tokens mantidos no backend.
- Clima: Open-Meteo no protótipo; validar licença/atribuição e limites comerciais para produção.

## Próximos marcos
1. Validar qualidade do avatar gerado a partir de fotos reais voluntárias.
2. Definir política de privacidade, consentimento, exclusão e retenção das fotos.
3. Criar pipeline para roupa 3D, primeiro com algumas peças-modelo para validar caimento.
4. Implementar conta e persistência em nuvem.
5. Integrar Google Calendar com consentimento explícito e escopo mínimo.
6. Implementar amizades, convites e compartilhamento privado por look.
7. Testar desempenho mobile e otimizar modelos/texturas GLB.

## Observação de fidelidade
A meta de representar 80% da aparência/roupa precisa ser validada com testes comparativos. Não é uma garantia que possa ser inferida apenas pela escolha do motor 3D. Depende da qualidade da captura, topologia/rig, texturas, medidas, assets das roupas e ajuste ao corpo.

## Conferência de integração (0.5)
- Sintaxe JS e IDs da interface verificados; somente dois presets integrados.
- Ambos os GLBs decodificados com GLTFLoader Three.js 0.170.0 em Node: 128 malhas skinned, 23 ossos, grupos de todas as variantes, seleção/ocultação, materiais isolados entre instâncias, cores e restauração, pose e texturas incorporadas.
- Prévias renderizadas no Blender conferidas. Validação visual/interativa em um iPhone real e ajustes de caimento ainda são pendentes.
- Rode `python tests/check_vesti.py` para validar os modelos e a interface.

## Publicar no celular
Este projeto é um site estático e pode ser publicado pelo GitHub Pages. O workflow em .github/workflows/deploy-pages.yml publica cada atualização enviada à branch main. No primeiro envio, habilite Pages em Settings → Pages → Build and deployment → GitHub Actions. O endereço ficará no formato https://guigox22.github.io/vesti-web/.
O site publicado é público na internet. O catálogo e as fotos de referência continuam no armazenamento local do navegador; não inclua dados privados no código.

## Configurar login Google
1. No Google Cloud Console, crie um cliente OAuth 2.0 do tipo **Aplicativo da Web** e configure a tela de consentimento.
2. Em **Origens JavaScript autorizadas**, adicione `https://guigox22.github.io` e, para desenvolvimento, `http://localhost:8000`.
3. Cole o Client ID público em `src/google-config.js`. Não adicione `client_secret`, senha nem token ao projeto.
4. Publique novamente. O usuário escolhe a conta e consente com o login Google; o Vesti mostra nome e e-mail no navegador.

Para autenticação de verdade com sessão, dados sincronizados e acesso a APIs Google, o Vesti precisa de backend e validação do token. O login de perfil acima sozinho não protege dados nem cria contas persistentes.

### Compatibilidade WebGL
Se o navegador não conseguir criar um contexto WebGL, o app continua funcionando com prévia estática do avatar padrão, controles de configuração e salvamento local. As mudanças não são exibidas nessa prévia; a renderização e customização visual exigem WebGL.
