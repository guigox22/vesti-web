# Vesti: investigação da versão 0.5 e direção do produto

Base examinada: `4582808d24ba987cb8d8e80327eea341b835ad38`, branch `main`.
Investigação local em 21–22/12/2026. Nenhuma alteração de implementação na main.

## Objetivo entendido

O Vesti deve ajudar a pessoa a organizar suas roupas e decidir o que vestir,
visualizando combinações em um avatar que a represente. Foram confirmados na
conversa o estilo **semirrealista** e os dois caminhos de criação: **editor de
personagem** e **foto**. As imagens atuais são **material de teste**, conforme
esclarecimento do usuário; seu acabamento e peso não definem os assets finais.

Interpretação da jornada: criar avatar → cadastrar peças → experimentar
combinações → salvar/reutilizar looks → planejar com clima e agenda. As telas e o
README apontam também para amizades e compartilhamento. Prioridade comercial,
público específico e o nível de fidelidade física do caimento ainda não foram
definidos. Esses pontos não são requisitos já aprovados.

O núcleo que precisa funcionar em conjunto é **pessoa, avatar, roupa e look**.
Uma coleção de personagens customizáveis, isolada das roupas cadastradas, ainda
não realiza essa jornada.

## O que existe hoje

| Área | Evidência e limite |
|---|---|
| Aplicação | Site estático, HTML/CSS e JavaScript nativo. Three.js 0.170.0 por CDN. Não há framework de aplicação, servidor ou banco remoto. |
| Avatares | Dois GLBs modulares; cada um tem 23 ossos e 128 malhas. Troca real de geometria para cabelos, roupas, calçados e acessórios. |
| Editor | Escolha entre variantes e cores, escala visual de altura/largura e uma pose dos braços. Sem edição de rosto, medidas anatômicas ou tom de pele na interface atual. |
| Foto da pessoa | Prévia local de até quatro arquivos. Não há chamada para gerar avatar. |
| Armário | Cadastro, busca, filtro e exclusão local. Fotos em data URLs no localStorage. |
| Provador | Selecionar uma peça cadastrada aplica sua cor; a geometria continua sendo a variante escolhida separadamente no editor. |
| Looks | Salva cópias dos objetos das peças e mostra nomes/emojis. Não guarda toda a composição visual nem oferece reaplicação. |
| Conta | Google Identity Services exibe o perfil. Não há sessão de servidor nem separação/sincronização dos dados por usuário. |
| Clima | Consulta real ao Open-Meteo; obtive temperatura e descrição com fallback São Paulo. |
| Agenda e social | Telas preparadas; botões informam pendência de integração. |
| Publicação | Workflow publica a main no GitHub Pages; não executa os testes antes do deploy. |

Fontes locais: [app.js](../../src/app.js),
[editor 3D](../../src/vesti-avatar.js),
[interface](../../index.html) e [README](../../README.md).

## Como os personagens são criados

O navegador **carrega modelos previamente produzidos**. Os arquivos editáveis
estão em `modelagem/`, e os GLBs exportados estão em `src/assets/`. Não encontrei
um gerador de modelos ou uma rotina de construção/exportação reproduzível no
repositório.

A base declarada é Realistic Human, da Mint. A página original identifica o
asset como uma figura masculina estática e informa CC0; isso confirma a
declaração de procedência do README, sem demonstrar que seja uma base adequada
para todos os requisitos futuros do Vesti. [Fonte original](https://mint.gg/free-3d-models/realistic-human).

O feminino é uma adaptação dessa base, fato descrito no README e nos metadados
do Blender. Os GLBs não possuem morph targets nem animações gravadas. A fonte
Blender feminina também não possui shape keys. Os seletores ocultam/exibem
grupos marcados por `vesti_variant_slot` e `vesti_variant`; os controles de
silhueta e altura alteram a escala do objeto inteiro. A pose usa rotações de
três ossos, não um sistema completo de animação.

Para o editor pretendido, recomendo bases com rosto e anatomia trabalhados,
deformações controladas, rig comum, materiais consistentes e regras de encaixe
das roupas. A melhoria visual depende desse conjunto; os materiais provisórios
atuais não devem virar a especificação artística definitiva.

## Problemas que continuam na 0.5

| Prioridade | Problema | Evidência |
|---|---|---|
| Alta | JSON inválido em looks interrompe a inicialização; objetos/null no lugar de arrays quebram o uso posterior. | `app.js:12–14,169,173`; falhas reproduzidas com trechos originais em Node. |
| Alta | Cadastro anuncia sucesso depois de uma falha ao gravar. A peça fica em memória, o formulário fecha e os dados não persistem. | `persistWardrobe` captura o erro sem retornar falha; callback continua. Reproduzido com quota simulada. |
| Alta | Cada look duplica as peças completas, incluindo fotos. Salvamento de looks não trata erros de quota. | `app.js:173–174`; teste com uma foto sintética repetida em dois looks produziu cerca do dobro dos caracteres. |
| Alta | Uma peça não possui vínculo com sua representação 3D. Selecionar uma camiseta do armário pode recolorir um moletom escolhido no editor. | `app.js:51–68,168`; não há campo de variante/asset na peça. |
| Alta | Look não captura avatar, variante da roupa, acessórios e ajustes necessários para reproduzir a aparência. | Registro contém apenas `name` e `items`; não há botão para vestir o look salvo. |
| Média | Importar um GLB deixa o seletor no preset anterior. “Salvar personagem” grava esse preset e não o modelo importado. | `app.js:142–161`; arquivo e URL não são persistidos. |
| Média | Importação não tem orçamento de tamanho/geometria; uma exceção ao instalar um modelo pode remover o anterior antes da validação terminar. | `app.js:32–33,142–150`; análise estática, sem teste de estresse com arquivo hostil. |
| Média | Altura e silhueta são globais, apesar das customizações de roupa serem individuais por personagem. | `app.js:107–118,159–161`. |
| Média | Cabeçalho ultrapassa a largura do celular. | Em viewport 390×844, página com 408 px e borda direita do bloco Google em 408,09 px; corte confirmado visualmente. |
| Média | Login local não está autorizado para a origem testada. | Console: `The given origin is not allowed for the given client ID.` Não comprova o estado do domínio publicado. |
| Média | Falta validação de fluxos no pipeline. | Workflow só publica; teste Python é estrutural e de sintaxe. |

Também há liberação incompleta de recursos 3D substituídos e URLs de fotos não
revogadas. O código libera materiais customizados, mas não faz a gestão completa
de geometrias/texturas de importações e esqueletos. O risco de crescimento de
memória foi identificado por leitura; não foi medido em um aparelho.

A ausência de backend, geração por foto e agenda não é apresentada aqui como
uma integração quebrada: são funcionalidades ainda ausentes, já reconhecidas no
README. O produto deverá implementá-las para entregar os respectivos fluxos.

## Dados: estrutura recomendada

Separar a roupa que a pessoa possui, a imagem dessa roupa e o asset que a
representa em 3D. Separar também um avatar-base de uma configuração individual.

| Entidade | Responsabilidade e relacionamentos |
|---|---|
| Perfil | Dono dos avatares, peças e looks; preferências e controles de privacidade. |
| Arquivo/asset | Foto, textura ou GLB armazenado uma vez; tipo, tamanho, versão, procedência e ciclo de retenção. |
| Avatar-base | Rig, malha, parâmetros suportados, versão e compatibilidade com roupas. |
| Avatar da pessoa | Referência à base; parâmetros validados; origem manual/foto; revisão e assets resultantes. |
| Peça do armário | Dono, nome, categoria, atributos, tamanho quando informado, referências a fotos e representação 3D. |
| Representação 3D da peça | Asset/variante, material, cor, rig compatível, regras de camadas e ajuste. Pode ser uma aproximação explicitamente identificada. |
| Look e itens do look | Avatar/revisão, referências às peças, slot/camada e configuração visual versionada para restaurar a combinação. |
| Trabalho de geração | Provedor, entrada autorizada, estado, erro, resultado e controle de repetição/custo. |

```mermaid
erDiagram
    PERFIL ||--o{ AVATAR : possui
    PERFIL ||--o{ PECA : possui
    PERFIL ||--o{ LOOK : salva
    AVATAR_BASE ||--o{ AVATAR : origina
    AVATAR ||--o{ LOOK : apresenta
    LOOK ||--|{ ITEM_LOOK : contem
    PECA ||--o{ ITEM_LOOK : participa
    PECA }o--o| REPRESENTACAO_3D : usa
    ASSET ||--o{ REPRESENTACAO_3D : fornece
```

Regras necessárias: IDs estáveis; validação de esquema; relações pertencentes
ao mesmo usuário; confirmação da gravação antes de anunciar sucesso; migração
versionada com recuperação; política explícita para peça removida que participa
de look; armazenamento de fotos por referência, sem cópias em cada look.

IndexedDB serve para a etapa local e cache/offline. Conta e uso entre dispositivos
precisam de persistência remota, armazenamento de arquivos e autorização no
servidor. A escolha de trocar o frontend por React/Next não resolve esses
contratos e não é pré-requisito para corrigir o protótipo.

## Editor e foto devem convergir

Os dois caminhos precisam entregar um avatar compatível com o mesmo contrato de
rig, parâmetros e roupas. Um GLB gerado por imagem pode ser visualmente útil e
mesmo assim não permitir trocar roupa, editar o corpo ou reaproveitar o rig.
Essa compatibilidade precisa de teste, não pode ser presumida por ser GLB.

MetaPerson é candidato para experimentar selfie + edição. A documentação exige
credenciais de desenvolvedor e prevê exportação GLB, níveis de detalhe e
configuração de texturas. A API permite autenticação por token para evitar
expor o segredo no cliente. Ainda não foi validado com fotos, roupas e rig do
Vesti. [Início da integração](https://docs.metaperson.avatarsdk.com/getting_started/),
[API do editor](https://docs.metaperson.avatarsdk.com/js_api/).

Tripo oferece imagem→modelo e operações separadas de rigging. A API é
assíncrona e requer chave. É uma alternativa para experimentar assets gerados,
com avaliação posterior de editabilidade e compatibilidade. A documentação
informa retenção temporária dos resultados, o que exige copiar o resultado para
armazenamento do produto. [Documentação](https://developers.tripo3d.ai/en/docs/introduction).

Como referência de orçamento, a tabela consultada lista H3.5 com textura padrão
a US$ 0,40 e auto-rig a US$ 0,25 por operação. Isso não é custo total de avatar
pronto nem uma compra executada; tentativas, processamento adicional,
armazenamento e integração ficam fora dessa soma. [Preços consultados](https://developers.tripo3d.ai/en/pricing).

A conexão Higgsfield exigiu reautenticação na consulta de modelos. Não gerei
avatares, não enviei fotos e não consumi créditos. A investigação não valida
semelhança facial, qualidade anatômica ou roupa ajustada.

## Assets de teste e verificação

Os arquivos atuais medem cerca de 10,55 MB cada, com oito imagens 2048×2048,
223.630 triângulos somando todas as variantes e zero morph targets. A seleção
padrão contém aproximadamente 81.713 triângulos no masculino e 90.795 no
feminino; variantes ocultas não equivalem a triângulos desenhados por quadro.

O equivalente RGBA das oito imagens soma 128 MiB por modelo, antes de mipmaps.
É cálculo dos arquivos, não memória de GPU/RAM medida, nem previsão dos assets
definitivos. Conforme esclarecido pelo usuário, as imagens são provisórias.
Para produção, definir orçamento e medir os assets finais no aparelho-alvo.

Verificações realizadas nesta investigação:

- PASS: `python3 tests/check_vesti.py` na versão 0.5; ambos os modelos, variantes,
  IDs da interface e sintaxe passaram.
- PASS observado em navegador: carga dos dois personagens, troca de seletores
  de roupa/acessório e exibição do clima.
- FAIL observado em navegador: largura do cabeçalho mobile e autorização da
  origem local Google.
- FALHAS REPRODUZIDAS em execução isolada: dados inválidos, sucesso indevido após
  erro de gravação e duplicação da foto. O DOM e a quota desses testes são
  substitutos explicitamente identificados, não ensaios em produção.
- Inspeção de GLB e Blender: contagens, imagens, ausência de morph targets e
  shape keys na fonte feminina.
- Não executado: matriz completa de combinações, iPhone físico, teste de carga,
  conta em produção, geração por foto ou simulação física de tecido.

Evidências: [reprodução](verificar-falhas.cjs),
[resultados isolados 0.5](evidencias/falhas-0.5.json),
[medidas dos assets](evidencias/assets-0.5.json),
[inspeção Blender](evidencias/blender-feminino-0.5.txt).

## Ordem proposta para continuar

1. Corrigir persistência, validação e recuperação; migrar dados preservando a
   configuração modular nova. Critério: falha de gravação preserva formulário e
   estado anterior; peça/foto é armazenada uma vez.
2. Conectar peça → representação 3D → look. Critério: salvar, recarregar e vestir
   o look restaura as escolhas e cores, inclusive depois de mudar de tela.
3. Produzir uma base semirrealista e algumas roupas de referência com contrato
   de rig/morphs. Critério: revisão frontal, lateral, traseira e em pose, sem
   encaixes incorretos nas combinações de referência.
4. Provar foto → avatar compatível com o mesmo editor. Medir reconhecimento da
   aparência pelo próprio participante, tempo, custo e capacidade de editar e
   vestir; usar fotos autorizadas. Uma imagem renderizada não comprova o fluxo.
5. Implementar conta/persistência remota para uso entre dispositivos. Depois,
   recomendações, agenda e compartilhamento com seus respectivos controles.

O checkpoint `13aa9dc` na branch de correções permanece **incompleto e não
testado**. Foi iniciado sobre a 0.4: não deve ser aplicado mecanicamente à 0.5,
pois sua normalização ainda não contempla `vesti_female` e as customizações
modulares. A investigação atual está separada dessa implementação pausada.
