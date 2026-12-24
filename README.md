# Vesti Web — versão 0.32.0

## Arcade Vesti: missões 3D, economia e progressão

- Seis jogos ativos: Pesca de Precisão, Logística Expressa, Rally Aurora, Mina de Relíquias, Rede de Energia e Patrulha de Drones. Todos têm etapas, controles de movimento e interação, radar, objetivos, dificuldade e resultados por medalha. Os modos simples antigos foram retirados do catálogo, sem apagar registros antigos.
- Cinco dificuldades desbloqueadas nos níveis 1, 10, 25, 50 e 75. Novas missões têm XP ajustado por `0.85 / min(1.65, 1 + (nivel - 1) * 0.008)` e uma redução adicional ao jogar abaixo da maior dificuldade desbloqueada. A redução inicial de 15% se aplica à experiência nova; níveis, moedas e conquistas antigas não são retirados. Os patamares de evolução do terreno permanecem.
- Medalhas bronze, prata e ouro pagam 80%, 90% e 100% da recompensa máxima da missão, respectivamente; missões não concluídas não pagam. O nível, a dificuldade e os objetivos determinam recompensas; pontuação e conclusão são validadas no cliente. O sistema ainda não é uma economia autoritativa no servidor.
- Limites de tempo e pagamentos foram verificados por simulações determinísticas das 30 combinações de jogos e dificuldades. Valores iniciais devem ser refinados com telemetria e testes de jogadores reais.
- Referências de design: [Roblox — Balance virtual economies](https://create.roblox.com/docs/production/game-design/balance-virtual-economies), [Unity — Building a game economy](https://unity.com/how-to/building-game-economy-guide-part-2). Implementação original do Vesti.
- Futuro: minigame de jet ski vinculado ao desbloqueio do lago no nível 40 (ainda não implementado).

---

# Vesti Web — versão 0.31.2

## Meu terreno: evolução com moedas Vesti

- Botões de evolução ancorados aos objetos 3D; o botão ＋ no início e a opção Evoluir durante o passeio abrem a lista completa.
- Casa, árvores, lago, cercado, garagem e pet possuem níveis progressivos e mudanças visuais. A garagem é uma estrutura para futuros veículos, sem carro nesta versão.
- Andar aqui: explore o próprio jardim e o interior da casa com joystick ou WASD, câmera livre, obstáculos e transição pela opção Entrar/Sair de casa. Parque e amigos continuam separados. Mapa 2D do terreno disponível sem WebGL.
- Novas contas começam com pet bloqueado; adoção inicial custa 160 moedas. Contas legadas com um pet salvo mantêm o cão no nível 1. O nome e a pelagem ficam preservados.
- Melhorias usam apenas moedas virtuais, com preço e nível atual visíveis. O débito e a melhoria são persistidos juntos no documento revisionado da conta; nenhuma alteração em pagamentos reais.
- Preços iniciais sujeitos a balanceamento. A avaliação gráfica e a performance em aparelhos reais permanecem necessárias.

---

# Vesti Web — versão 0.28.1

Correção de inicialização no GitHub Pages: os módulos `premium-products.js` e `studio-expansion.js` não estavam na lista de arquivos publicados, apesar de estarem no repositório. O workflow agora valida as dependências locais no artefato e interrompe a publicação se algum módulo estiver ausente. A entrada também exibe erro e opção de tentar novamente em vez de ficar indefinidamente verificando sessão. Nenhum dado de conta, personagem ou loja foi alterado.

---

# Vesti Web — versão 0.28.0

## Estúdio ampliado e coleção Premium

- Novos modelos: 10 penteados, 7 barbas/bigodes com cor independente, 8 partes de cima, 6 partes de baixo, 6 calçados e 10 acessórios gratuitos. Ambos os personagens Studio continuam disponíveis. As peças antigas permanecem gratuitas e com os mesmos identificadores.
- Jogos → Premium: quatro coleções originais com 12 peças exclusivas, materiais metálicos e emissivos animados. A experimentação em 3D não modifica os dados salvos, não concede propriedade e termina ao sair da prévia. Os efeitos respeitam a preferência de movimento reduzido.
- Valores iniciais em BRL: Neon Pulse R$ 14,90; Solar Regal R$ 19,90; Prism Dream R$ 17,90; Star Rider R$ 22,90. Preços provisórios.
- **Checkout desativado**: integrar Mercado Pago (Pix/cartão) em uma etapa posterior, com credenciais exclusivamente no servidor, homologação, webhooks autenticados e validação de valor/moeda/status/identificador do pedido. Nenhuma compra real é simulada ou criada pelo navegador.
- A migração `202612230003_vesti_premium.sql` prepara catálogo e pedidos privados vinculados à identidade Supabase/Google, RPC de inventário isolado por conta e filtro de peças não adquiridas no parque. A origem de uma concessão deve ser uma confirmação verificada pelo servidor, nunca o retorno do navegador. Aplicar a migração no Supabase antes de habilitar vendas.
- Testes adicionais cobrem o catálogo, as malhas 3D, o rig e as permissões de compra. A avaliação visual e de performance em celulares reais ainda é necessária.

---

# Vesti Web — versão 0.24.0

## Ambiente 3D em tela cheia e clima integrado

- Corrigida a regra CSS do modo 3D (o valor `3d` precisa estar entre aspas). O canvas agora cobre toda a área do aplicativo, inclusive em celulares; a fotografia, a névoa CSS e a chuva antiga ficam ocultas quando o motor 3D está ativo. Os botões permanecem sobre a cena.
- O mesmo céu, iluminação e neblina dependentes do horário e da previsão atual de São Paulo são usados no jardim e no Parque Vesti. Chuva, tempestade mais intensa e neve usam partículas tridimensionais que respeitam a profundidade da cena; o telhado protege o volume da casa. Interior sem precipitação, com luz própria. Céus limpo, parcialmente nublado, nublado, nevoeiro, nascer/pôr do sol e noite têm paletas distintas.
- O painel de personalização mobile usa deslocamento de projeção para enquadrar o avatar acima do painel, sem cortar o mundo. O mapa 2D de emergência também ocupa toda a área do app e recebe o clima/horário.
- Sem alterar a conta, customizações, móveis, pet ou controles. Os testes cobrem seletor CSS, viewport, condições climáticas e geometria/partículas no Three; a avaliação gráfica 3D em aparelhos reais permanece necessária.

---

# Vesti Web — versão 0.23.0

## Joystick analógico, câmera livre e casa em mundo 3D

- **Passear:** joystick circular com zona morta, velocidade proporcional e diagonais; solte para parar. WASD e setas do teclado continuam disponíveis no computador. Arraste a área livre da tela (ou com o mouse) para orbitar a câmera enquanto caminha; pinça/roda altera distância. O direcional acompanha o ângulo atual da câmera. **Câmera** recentraliza a vista sem mudar a posição, e **Reiniciar** volta ao início.
- **Casa e pet:** a cena principal agora usa uma câmera e um único espaço 3D, com o avatar, cão, casa e sombras fixos no terreno. A casa tem fundação sobre gramado seco, janelas laterais e traseira; o lago tem margem separada. Árvores, colinas e iluminação formam o cenário em 360°, sem sobrepor a casa a uma foto plana. A antiga foto permanece na tela de entrada e na prévia sem WebGL.
- **Ver ambiente / Ver personagem:** enquadramento automático da casa ou do cômodo em celular e desktop. Arraste em qualquer ângulo e use pinça/roda para aproximar. Dentro da sala, as paredes próximas da câmera se ocultam para mostrar a mobília; paredes e móveis não mudam de posição. O clima atual continua comandando céu, iluminação e efeitos externos.
- O passeio continua isolado da casa e do Estúdio. Nenhum dado de conta, customização, progresso ou banco de dados foi alterado. O mapa 2D de emergência também aceita o joystick e rotação/zoom.
- Testes automatizados: entrada analógica, velocidade, rotação relativa, dedos independentes, geometrias e enquadramento da casa nos formatos retrato/paisagem (Three r170 com dependência de teste local). A qualidade gráfica e performance ainda devem ser conferidas no aparelho real.

---

# Vesti Web — versão 0.22.0

## Parque Vesti — movimentação livre

- A partir do botão **Passear**, na tela inicial ou na aba Jogos, o usuário entra em um parque original em 3D. O personagem mantém o modelo, a roupa, os acessórios, os ajustes de corpo e rosto e o broche equipado. A casa e o pet continuam no ambiente normal e não são afetados pela caminhada.
- **Computador:** WASD, setas do teclado ou direcional na tela. **Celular:** segure as setas do direcional; toques curtos também movem o personagem. Voltar (ou Esc) encerra o passeio; Reiniciar retorna ao ponto inicial.
- A câmera acompanha o personagem com orientação fixa. O movimento diagonal é limitado à mesma velocidade máxima, há colisões com obstáculos e delimitação física do mapa. As articulações de quadril, joelho e tornozelo movimentam a roupa e os sapatos; os braços balançam durante a caminhada.
- A cópia usada na exploração é independente do Estúdio: não altera pose, posição, aparência, câmera, casa ou salvamento da conta. A posição da exploração reinicia a cada visita. Não há recompensas por caminhar nesta versão; a Trilha dos Cristais e a loja continuam disponíveis.
- Sem WebGL, o mesmo parque dispõe de um mapa 2D com os mesmos controles e detecção de obstáculos. É uma alternativa funcional, não uma representação tridimensional equivalente.
- Testes: controles, velocidade, colisões, animação, pesos do esqueleto, ciclo de vida e interface. Validação adicional de geometria em Three r170, quando instalado localmente.
- Próximo passo: cristais coletáveis no próprio parque e missões ligadas à progressão, após validar a caminhada em dispositivos reais.

---

# Vesti Web — versão 0.21.0

## Trilha dos Cristais, progressão e loja

- O personagem gira sobre o próprio eixo. A casa, o pet e a paisagem têm uma câmera fixa e independente, inclusive ao dar zoom ou abrir a visualização do rosto. O pet preserva as próprias animações, sem reagir à rotação do personagem.
- Nova aba **Jogos**. Na Trilha dos Cristais, explore uma grade 5×5 com cinco cristais distribuídos aleatoriamente e 18 passos por partida. Toque em uma casa vizinha, use o direcional ou as setas do teclado. Cada cristal rende seis moedas Vesti e dez XP; coletar todos rende mais dez moedas e vinte XP. O jogo também roda sem WebGL.
- Ganhe níveis a cada 100 XP. A loja inicial oferece um jardim de cristal (45 moedas), um tapete pôr do sol (70 moedas) e um broche Prisma (100 moedas). Quem adquirir poderá ativar e retirar o item sem comprá-lo novamente. Os dois móveis aparecem na sala, e o broche aparece no avatar Studio. Nenhuma personalização previamente gratuita foi bloqueada.
- Três conquistas iniciais: primeira trilha, 25 cristais, primeiro item. O progresso é armazenado no documento privado da conta Google em `avatarSettings.world.progress` (visitante: armazenamento local), com o mesmo salvamento revisionado para o avatar. Partidas em andamento são locais à sessão; só partidas finalizadas geram recompensas.
- **Economia experimental:** moedas são virtuais, não valem dinheiro, não são compráveis nem negociáveis e não há premiações financeiras. A lógica de pontos é executada no cliente e não é à prova de fraude. Antes de competição pública, comércio, pagamentos ou itens com valor real, é preciso migrar a economia para operações verificadas pelo servidor, com histórico de transações e prevenção de abuso.
- Próximas propostas: exploração 3D com o próprio personagem, jardim de cultivo e atividades do pet, missões cooperativas, e ampliação do catálogo de móveis e roupas.

---

# Vesti Web — versão 0.20.0

## Mundo Vesti: animações, casa e companheiro

- Os dois personagens Studio continuam intactos, com saudação animada automática no modo natural e botão **Acenar**. A saudação usa ombro, cotovelo, pulso e cabeça; as peças seguem as articulações. Respiração, pequenos movimentos corporais e animações faciais permanecem ativos. Pausar e a preferência de movimento reduzido também controlam o pet.
- A paisagem ao ar livre possui a primeira fachada da casa. **Entrar em casa / Sair de casa** alterna entre ela e uma sala 3D com piso, sofá, janela, iluminação e decoração, sem descarregar o personagem. O clima externo continua sendo atualizado; efeitos de chuva não aparecem dentro.
- **Pet** abre a personalização do cãozinho 3D original (nome e três pelagens); **Fazer carinho** ativa uma reação lúdica. O companheiro aparece nos dois locais.
- Local atual, nome e pelagem são armazenados em `avatarSettings.world` junto aos dados privados do personagem (mesmo autosave Google/Supabase; visitante usa armazenamento local). Contas anteriores recebem padrões sem migração de banco. Nenhuma alteração nas credenciais, na política RLS ou no esquema SQL.
- Próximas etapas: mobília personalizável, outras espécies, visitas, minijogos e conquistas. Esta versão não tem locomoção livre, interações sociais nem sistema de pontuação.

---

# Vesti Web — versão 0.19.0

## Ativação do armazenamento em nuvem

- Projeto Supabase Vesti provisionado no plano gratuito; migração SQL privada aplicada com sucesso. Auditoria no banco confirmou RLS ativo nas duas tabelas, nenhum acesso anônimo e nenhuma inserção direta por usuários autenticados.
- Site URL e Redirect URL configurados exatamente para `https://guigox22.github.io/vesti-web/`. O provedor Google foi habilitado no painel Supabase após configuração do cliente OAuth.
- A configuração pública de conexão foi preenchida em `src/cloud-config.js` com URL e publishable key. O Google Client Secret e chaves privilegiadas ficam fora do código.
- O login real e a recuperação de personagens em múltiplos dispositivos devem ser validados com contas Google reais após a publicação. Os testes de isolamento local e de banco simulado não substituem esse teste.
- Se houver uma falha no OAuth em produção, deixe a configuração pública vazia novamente e republique para restaurar o modo local. Não desative RLS nem publique segredos para resolver problemas de conexão.

---

# Vesti Web — versão 0.18.0

## Personagens vinculados à conta Google

- Alterar cabelo, rosto, corpo, pose, roupas, cores, acessórios ou o personagem ativo agora dispara salvamento automático (750 ms após a última alteração). O botão **Salvar personagem** confirma imediatamente; a tela informa o estado da gravação.
- **Conta → Meus personagens** permite acessar os dois modelos Studio, cada um com personalização independente. O último modelo utilizado também é persistido. Os estilos completos continuam disponíveis em Estilos.
- Uma conta autenticada por Google via Supabase retoma os personagens privados depois de reabrir a página ou entrar em outro dispositivo. A UID verificada determina a linha privada no banco. A sessão é persistente, e as políticas RLS/CAS existentes impedem gravações em outra conta e sobrescritas silenciosas por outro dispositivo.
- Na primeira entrada em uma conta vazia, se houver dados Studio no navegador, o usuário escolhe importar personagens/estilos ou começar do zero. A cópia local nunca é apagada, e roupa/fotos do antigo inventário não são importadas. Uma conta já existente nunca é substituída por dados locais.
- Alterações são enfileiradas, inclusive junto com edições de estilos. Em caso de conflito ou falha, a interface não apresenta confirmação indevida; permite tentar novamente ou atualizar a conta. Antes de sair, tenta salvar as alterações pendentes. Fechar abruptamente o navegador sem confirmação pode perder as alterações ainda pendentes.
- **Pendente para uso real em dois dispositivos:** provisionar o Supabase, aplicar a migração SQL e habilitar Google OAuth conforme a seção de ativação da versão 0.8.0 abaixo. A URL e a chave pública seguem vazias até a configuração. Enquanto isso os personagens são salvos automaticamente no navegador, não na conta Google. Não colocar segredos no repositório.

---

# Vesti Web — versão 0.17.0

## Entrada e sessão

- A abertura agora mostra uma tela de boas-vindas e login antes do Estúdio. A marca no cenário e na entrada é somente o texto Vesti, sem o quadrado verde.
- A sessão Google verificada pelo Supabase (quando configurado) continua persistente e abre diretamente o personagem da conta após validação no servidor. Uma sessão inválida não abre o espaço privado nem o espaço local silenciosamente.
- Enquanto o Supabase ainda não está provisionado, o botão oficial Google Identity Services identifica apenas o perfil nesta sessão. O token não é guardado, não é usado como autorização e não vincula os dados locais à conta Google. O modo visitante é explicitamente permitido; a escolha do visitante vive apenas na aba. A ação Sair retorna à entrada. Não existe cadastro por senha nesta versão.
- O cenário e a renderização do personagem só são iniciados depois da entrada. A coleção Studio e os registros salvos da versão anterior permanecem intactos.

---

# Vesti Web — versão 0.16.0

## Nova direção: estúdio de personagens e futura rede social

O Vesti deixa de ser um aplicativo de inventário de roupas e planejamento de agenda. A nova interface oferece apenas os modelos originais **Vesti Studio masculino e feminino**, com personagem central em 3D, cenário por horário/clima de São Paulo, rotação, zoom, aproximação do rosto e animações naturais. Escolhas são compartilhadas entre ambos os modelos, com ajustes de proporções de cada corpo.

- Coleção de 17 partes de cima, 11 partes de baixo (incluindo saias), 11 calçados, 4 meias (mais opção sem meias), 24 acessórios e 16 penteados (incluindo sem cabelo). Cores editáveis por peça/categoria, acessórios com grupos mutuamente exclusivos, 16 ajustes faciais e opções de pele, olhos, lábios, barba, sardas e brincos.
- **Estúdio → Salvar personagem** persiste as configurações separadas dos dois personagens. **Salvar estilo** cria um snapshot completo de aparência sem foto ou item de inventário, recuperável em **Estilos**.
- O cadastro de peças reais, inventário, recomendações e agenda não fazem mais parte da interface. Os registros antigos e os modelos realistas permanecem preservados para migração/rollback, sem serem oferecidos ao usuário. Exportação de backup disponível em Conta.
- O sistema social (amigos, visitas, presentes, mensagens) ainda não foi implementado. O armazenamento local via IndexedDB continua disponível; o login Google com banco em nuvem requer provisionamento do Supabase descrito no histórico abaixo.
- Peças 3D originais construídas proceduralmente, sem marcas ou assets de jogos. As categorias são exclusivas; não há simulação de tecido ou encaixe físico. Alguns itens volumosos podem se sobrepor. Validação de todas as combinações e desempenho em celulares reais ainda pendentes.

## Desenvolvimento

Abra o projeto por um servidor HTTP (GitHub Pages em produção). Three.js r170 é carregado por import map. Rodar `npm ci && npm test` para testes de persistência, catálogo e compatibilidade; `python tests/check_vesti.py` valida interface e assets históricos.

---

## Histórico técnico das versões anteriores

O restante deste arquivo documenta funcionalidades anteriores, não disponíveis na nova interface.

### Vesti Web — versão 0.15.0

Protótipo web responsivo com foco no provador 3D e na personalização híbrida.

## Vesti Studio — masculino e feminino personalizáveis (0.15.0)

- Quatro personagens disponíveis. O Studio feminino possui silhueta, rosto e cílios distintos, com o mesmo sistema de roupas e acessórios do Studio masculino. Selecione o personagem no Provador. A versão realista permanece disponível.
- 16 opções de cabelo (incluindo sem cabelo), com cor livre, seleção por lista ou galeria de miniaturas renderizadas do próprio modelo. Todos os estilos podem ser utilizados nas duas versões Studio. Boné oculta o penteado enquanto estiver equipado.
- **Ver rosto e editar** permite 16 ajustes geométricos de olhos, sobrancelhas, nariz, boca, queixo e formato do rosto; oferece seis cores de íris, oito opções de tom de pele, seis cores de lábio, seis configurações de sobrancelha, quatro estilos de barba/bigode, três intensidades de sardas e três opções de brinco. Os controles são estilizados e não uma reprodução fotográfica.
- As alterações de forma, cores e acessórios são aplicadas à miniatura e ao provador, sem alterar o modelo realista. Cada personagem tem sua própria configuração de rosto, cabelo, roupa, altura, silhueta e pose; os looks capturam os novos ajustes e os looks 0.14 continuam compatíveis. A sincronização em nuvem depende da ativação já documentada. A prévia estática continua sem alterações quando WebGL não está disponível.
- O modelo foi gerado por código, com renderizações de verificação para os 16 penteados e ambos os personagens. Desempenho em aparelhos físicos e roupas femininas adicionais (saias, vestidos etc.) ainda precisam de trabalho.

## Vesti Studio — teste de direção artística (0.14.0)

- Terceiro personagem selecionável no **Provador → Personagem → Vesti Studio · Estilizado (teste)**. Os dois avatares anteriores e seus looks continuam disponíveis.
- Modelo 3D original construído com formas procedurais em Three.js, sem assets de jogos, com proporções estilizadas, cores planas, cabelo e roupas modulares. Não precisa baixar outro GLB. A mesma seleção aparece no cenário inicial.
- Seis penteados, três partes de cima, três partes de baixo, três calçados, cinco acessórios, cores personalizadas, silhueta e altura. O armário usa os mesmos vínculos de representação. O boné esconde o cabelo enquanto estiver equipado. A prévia estática não representa alterações.
- Inclui respiração, movimentos de cabeça e braços, piscadas e aproximação do rosto. Ajustes finos faciais da versão 0.13.0 continuam nos avatares realistas; ainda não são aplicáveis ao Studio.
- As configurações do Studio permanecem separadas e os looks guardam a referência específica `vesti-studio-v01`; os looks legados mantêm a referência anterior. A sincronização em nuvem segue dependente de provisionamento. É um protótipo de estilo, não um modelo final de produção nem um personagem de outro jogo.

## Editor facial (0.13.0)

- Em **Provador → Ver rosto e editar** ou **Personalizar rosto**, aproxime a câmera e altere 16 parâmetros, agrupados por formato do rosto, olhos, nariz, boca/lábios e sobrancelhas. O penteado e a cor do cabelo continuam disponíveis. O controle **Corpo inteiro** volta ao provador; **Restaurar rosto** redefine as proporções faciais. Em telas pequenas, a prévia permanece visível enquanto os controles são percorridos.
- Os ajustes geram morph targets locais nos dois modelos Vesti, preservando as texturas originais, os pesos de pele e a continuidade entre cabeça e pescoço. As amplitudes são conservadoras porque os GLBs originais não foram produzidos com topologia facial de alta definição. Não é uma reconstrução biométrica ou reprodução fiel de uma fotografia.
- Os olhos têm globos e íris texturizadas independentes, com cinco opções de cor além do castanho padrão e pequenos movimentos coordenados. Uma abertura recortada na malha recebe uma cavidade oral e duas arcadas dentárias recessadas; uma deformação ponderada da parte inferior do rosto simula o movimento da mandíbula. As pálpebras e os lábios ainda pertencem à superfície original, sem um rig dedicado. Se a geometria adicional não puder ser preparada, o editor permanece disponível para proporções, sem cor de olhos nem abertura de mandíbula.
- **Salvar** guarda as escolhas de cada avatar, usando o armazenamento existente (local ou nuvem quando configurada); os novos looks incluem as proporções e cores faciais. Looks antigos continuam compatíveis, com rosto neutro. A ativação de Supabase segue pendente. O editor facial exige WebGL e um dos dois avatares Vesti; modelos GLB próprios não recebem ajustes calibrados.
- Referências de desenvolvimento: [anatomia facial](https://www.ncbi.nlm.nih.gov/books/NBK551530/), [morph targets no Blender](https://docs.blender.org/manual/en/latest/animation/shape_keys/introduction.html), [rig facial e estruturas independentes no MetaHuman](https://dev.epicgames.com/documentation/metahuman/metahuman-dna-rig-definition-and-rig-operation). Para uma futura cabeça fotorealista, é necessário um modelo com topologia facial dedicada, pálpebras, olhos, boca e mandíbula detalhados, texturas e rig compatíveis com a web.

## Expressões faciais (0.12.0)

- Nos dois avatares Vesti, piscadas, sorrisos suaves, elevação e movimentos assimétricos das sobrancelhas acontecem em intervalos variados, combinados aos movimentos corporais já existentes.
- O rosto original é uma malha com olhos e boca incorporados à textura, sem olhos móveis, pálpebras, dentes ou articulação de mandíbula independentes. Subdividimos em memória apenas as duas variantes da cabeça e a malha adjacente do pescoço, preservando UVs e pesos da pele; quatro morph targets localizados aproximam as expressões. Os GLBs e as malhas de roupas originais permanecem **inalterados**.
- Em **Provador → Ver rosto**, a câmera se aproxima e passa por uma sequência de 12 segundos com piscadas, sorriso e sobrancelhas. **Corpo inteiro** volta à visualização normal. O botão de pausa sincronizado com a tela inicial e a preferência de movimento reduzido do sistema também valem para o rosto.
- As expressões são estados temporários da prévia, sem alteração nos looks salvos ou nas configurações do personagem. GLBs próprios não recebem a deformação calibrada nos dois modelos Vesti. Não há sincronização labial/fala ou rotação independente dos olhos; serão necessários olhos e boca modelados separadamente para obter realismo maior.

## Cenário dinâmico e movimentos naturais (0.11.0)

- A tela inicial preserva a paisagem imersiva e o personagem central. A mesma paisagem possui versões diurna, de crepúsculo, nublada e noturna (assets WebP locais); nebulosidade, nevoeiro, chuva, tempestade e neve combinam a imagem-base com filtros e partículas leves. A tempestade escurece a cena, sem strobo. Não há simulação física de clima, tecido molhado ou relâmpagos.
- Open-Meteo fornece as condições atuais, `is_day`, fuso da localização e horários de nascer/pôr do sol. A fase do cenário segue o relógio nessa região; amanhecer e entardecer usam uma janela em torno do evento solar. Se os horários solares faltarem, usa o indicador dia/noite ou, na ausência de dados, uma aproximação pelo relógio. O clima de referência continua sendo São Paulo, SP, até o usuário escolher **Usar minha localização**. Não confundir a previsão extrema do dia com o clima atual.
- A previsão é atualizada a cada dez minutos enquanto a aba está visível, além do botão de atualização e do retorno a uma aba inativa. Se a consulta falhar, a condição fica explicitamente indisponível e os efeitos de precipitação param (o horário visual continua estimado). Não há coleta contínua de geolocalização nem envio de roupas ao serviço.
- Os dois avatares Vesti usam movimentos procedurais suaves relativos aos ossos originais: respiração, inclinação do tronco, olhar para os lados, movimento dos ombros/braços e ajuste de postura. Os pés não recebem deslocamento. A pose de teste continua disponível e o provador conserva luz neutra para avaliar as cores. Não há morphs faciais/ossos dos olhos ou dedos nos GLBs atuais: piscadas, mãos nos bolsos, caminhada e animações complexas ainda exigem evolução do rig/modelagem.
- O botão de pausa ao lado de **Centralizar personagem** pausa movimentos e efeitos climáticos; a preferência de movimento reduzido do sistema é respeitada. Renderização e partículas não avançam em páginas/abas fora de vista. A opção de pose dos looks existentes continua compatível e não há migração de armazenamento. Prévia estática em dispositivos sem WebGL continua disponível.

Fonte da API: [documentação Open-Meteo](https://open-meteo.com/en/docs). Os cenários são ilustrações geradas para o Vesti, não imagens do clima ou da localização real do usuário.

## Google Calendar e planejamento de looks (0.10.0)

Na aba **Agenda**, clique em **Conectar Google Agenda**, escolha sua conta e autorize a leitura. O Vesti consulta somente a agenda principal, mostra os compromissos dos próximos 30 dias (incluindo recorrências e dias inteiros) e apresenta até três compromissos/looks na tela inicial. Não lê descrições, convidados ou anexos. A consulta usa a API REST Calendar v3, Google Identity Services OAuth token model e as permissões `openid email calendar.events.owned.readonly`. Não cria, altera nem exclui eventos do Google. Outros calendários, como aniversários de contatos, não são consultados nesta versão; eventos de aniversário da agenda principal aparecem normalmente.

**Ativação no projeto Google Cloud (necessária se ainda não configurada):**
1. Entre no [Google Cloud Console](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com), selecione o projeto que contém o Client ID público em `src/google-config.js` e habilite **Google Calendar API**.
2. Em Google Auth Platform → Clients, confirme o cliente Web existente e a origem JavaScript autorizada `https://guigox22.github.io` (sem barra/caminho); adicione `http://localhost:8000` somente para desenvolvimento.
3. Em Data Access, adicione o escopo `https://www.googleapis.com/auth/calendar.events.owned.readonly` (leitura dos eventos dos calendários próprios), além dos escopos de identificação `openid` e email. Em Audience, se houver modo de teste, adicione as contas Google de teste autorizadas. Para uso público de escopos sensíveis, revise os requisitos de verificação do Google.
4. No Vesti publicado, autorize a agenda e verifique que seus eventos reais aparecem. Caso o Google informe API desativada, origem inválida ou acesso negado, confira os passos anteriores. Não é necessário client secret no frontend nem chave de API para a consulta REST autenticada.

Referências: [modelo de token GIS](https://developers.google.com/identity/oauth2/web/guides/use-token-model), [Calendar events.list](https://developers.google.com/workspace/calendar/api/v3/reference/events/list), [escopos Calendar](https://developers.google.com/workspace/calendar/api/auth).

**Planejamento:** use **Planejar look** em um compromisso para selecionar um look salvo ou **Montar novo look**; a data é pré-preenchida na tela de salvamento. **Ver sugestões** usa a previsão e as recomendações do dia selecionado (até sete dias) e mantém o vínculo do compromisso. Também é possível planejar uma data manualmente sem Google. Replanejar não altera a combinação histórica; desmarcar não exclui o look. Se o evento mudar de data, a agenda sinaliza a diferença e oferece atualização manual. A ligação guarda somente uma impressão SHA-256 do identificador da conta e do evento junto da data planejada, sem nome do evento, tokens ou email no armazenamento do aplicativo (o nome do look é definido pelo usuário).

**Privacidade e limites:** o token de acesso, conta verificada via UserInfo e eventos ficam apenas na memória da sessão. A conexão expira ou desaparece ao recarregar; para reconectar, clique novamente. Desconectar limpa os eventos da tela sem revogar todos os escopos do aplicativo na conta Google; a tela oferece um link para gerenciar essa autorização. Quando o Supabase estiver ativo, a conta Google da agenda deve coincidir com a conta Vesti. No modo local, a autorização de agenda é independente do perfil Google; os looks ainda ficam neste navegador. O vínculo ao evento não é inserido no Google Calendar. Até 1.000 eventos por consulta, com aviso se excedidos; nenhuma sincronização em segundo plano.

## Sugestões inteligentes para vestir (0.9.0)
Na tela inicial, toque no clima ou role para **O que vestir?**. Selecione um dos próximos sete dias e a ocasião (dia a dia, trabalho, festa, passeio ou esporte).

- A previsão Open-Meteo informa temperatura atual, sensação, mínima/máxima, código da condição e chance máxima de precipitação do dia; esta última não significa chuva o dia inteiro. São Paulo é a referência inicial explícita. **Usar minha localização** solicita permissão do navegador e transmite coordenadas arredondadas (duas casas decimais) somente para consultar a previsão; nenhum dado do guarda-roupa é enviado ao serviço. **Atualizar** repete a consulta. Se indisponível, as sugestões continuam por ocasião, sem simular clima.
- O ranking local usa estação, estilo e variante 3D cadastrados nas peças, com uma ponderação de temperatura e um pequeno desempate por cores neutras. Até três alternativas diferentes, um item por grupo essencial (parte de cima **ou** agasalho, parte de baixo, calçado) e, quando há equivalente relevante, um acessório opcional. Não inventa roupas. Indica os grupos faltantes e peças sem equivalente 3D. Não determina tecido, isolamento, impermeabilidade, dress code ou caimento; não há sobreposição de roupas no avatar atual. Em caso de chuva, orienta a considerar proteção adequada.
- **Experimentar no avatar** substitui a seleção de peças do provador sem alterar os snapshots existentes. Personalizações manuais continuam disponíveis e peças não vinculadas não mudam a geometria. Ao salvar um look completo, a data escolhida fica pré-preenchida e pode ser alterada.
- Funciona em modo local e com o adaptador de conta já preparado, sem mudança no documento de dados, no banco ou no login. O plano de nuvem continua pendente de provisionamento. As recomendações são heurísticas, não IA generativa nem análise de fotos.

## Conta Google e armazenamento em nuvem (0.8.0 — integração preparada)

A versão 0.8.0 implementa um adaptador de persistência Supabase Auth + PostgreSQL que usa o mesmo documento de dados dos looks completos, sem migrar ou apagar o IndexedDB do visitante. **O serviço ainda precisa ser provisionado: o repositório contém URL e chave pública vazias em `src/cloud-config.js`.** Até a ativação, o site funciona como antes, com uma indicação explícita de que o perfil Google local não sincroniza dados.

### Ativação do projeto (uma vez)

1. Crie ou selecione um projeto exclusivo do Vesti no [Supabase Dashboard](https://supabase.com/dashboard/projects). Confirme o plano e as cotas de armazenamento escolhidos pelos responsáveis pelo projeto.
2. No SQL Editor do projeto, execute integralmente a migração [supabase/migrations/202612220001_vesti_private_cloud.sql](supabase/migrations/202612220001_vesti_private_cloud.sql). Ela cria as tabelas privadas, as políticas RLS e as funções atômicas. Revise os testes de isolamento antes de disponibilizar o projeto.
3. No Google Cloud Console, abra o cliente OAuth 2.0 Web do Vesti (já existe um Client ID público em `src/google-config.js`). Adicione o callback **`https://<ref-do-projeto>.supabase.co/auth/v1/callback`** nas URIs de redirecionamento autorizadas. Mantenha o domínio do Vesti entre as origens JavaScript autorizadas e, se o Google estiver em modo de teste, adicione as contas autorizadas a testar.
4. Em Authentication → Providers → Google no Supabase, habilite o provedor e configure o Client ID e **o Client Secret diretamente no painel do Supabase**. Nunca coloque o secret Google, uma chave secreta Supabase, uma chave service_role ou uma senha em um arquivo público ou no GitHub.
5. Em Authentication → URL Configuration, use `https://guigox22.github.io/vesti-web/` como Site URL e adicione exatamente esse endereço à lista de Redirect URLs. Para desenvolvimento, adicione separadamente a URL local necessária.
6. Em `src/cloud-config.js`, preencha apenas a URL pública HTTPS do projeto e a **Publishable key** (`sb_publishable_...`). O código carrega a versão fixada da biblioteca Supabase e habilita Google OAuth com PKCE. A identidade é verificada no servidor Auth com `getUser()`, não pelo e-mail ou por decodificar um token no navegador.
7. Publique a alteração de configuração. Entre com duas contas reais diferentes e verifique que peças, fotos e looks são privados; teste com a mesma conta em dois dispositivos. Não desative RLS para resolver problemas de conexão.

Documentação oficial: [Google Auth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [API keys](https://supabase.com/docs/guides/getting-started/api-keys) e [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).

### Após a ativação

- Em **Conta**, escolha **Entrar com Google**. A URL OAuth redireciona de volta ao Vesti; a sessão autenticada determina o identificador privado da conta.
- Uma conta nova começa vazia. Se existir uma base de visitante neste navegador, aparece **Importar dados locais**. Só importe se esses dados pertencerem a você: é exigida confirmação explícita antes do envio de roupas, looks, fotos e ajustes do avatar. O visitante permanece preservado e nenhuma conta existente é sobrescrita na importação.
- **Salvar personagem**, adicionar/editar/excluir peças e **Salvar look** passam a gravar na nuvem quando autenticado. Na outra tela, entre com a mesma conta e/ou escolha **Atualizar dados**. O app é online durante a sessão da conta; não há fila offline nem sincronização contínua por websocket. Sem conexão ou sessão validada, não se mostra o armário do visitante como se fosse da conta.
- **Sair** encerra a sessão deste navegador e volta ao modo local separado. A exportação enquanto autenticado contém apenas a base daquela conta, sem os backups antigos do visitante.

### Projeto de dados e segurança

- `vesti_documents`: um documento de metadados por UID Supabase (FK auth.users), com revisão monotônica. Guarda as configurações dos avatares, armário e snapshots completos de looks. A conta é identificada pela UID autenticada, não por um e-mail recebido no cliente.
- `vesti_photos`: imagens raster privadas por UID e identificador, sem URLs públicas. A foto é enviada separadamente apenas quando necessária; fotos históricas permanecem referenciadas. O commit dos metadados verifica todas as referências e remove fotos não utilizadas; uploads interrompidos podem ficar privados temporariamente e são limpos em operações posteriores. Limites do protótipo: 250 imagens/100 MiB de dados raster codificados por conta, 2,2 milhões de caracteres por imagem e 2 MiB de metadados por documento. A confirmação é atômica e o CAS evita sobrescrita silenciosa de uma versão mais recente.
- RLS permite leitura apenas ao proprietário autenticado; o visitante não tem privilégios de leitura/escrita. A escrita usa RPCs com `security definer` e `search_path` vazio, conferindo `auth.uid()` e o UID esperado; acesso direto de escrita é revogado. A mudança de conta bloqueia o workspace em memória e recarrega a aplicação. A chave publicável não concede acesso de administrador.
- O SDK gerencia os tokens de sessão; nenhum token OAuth ou secret é armazenado no documento do aplicativo. O protótipo usa um documento JSONB e fotos separadas no PostgreSQL, não um bucket de objetos. Para crescimento, migrar imagens para Storage privado e decompor looks/armário em tabelas normalizadas antes do compartilhamento granular.
- Compartilhamento e amigos ainda não estão habilitados: a base privada será a fonte para futuramente conceder acesso explícito a um look específico, sem liberar a conta inteira. Google Calendar também requer autorização separada.

**Verificação local:** 32 testes automatizados incluindo PostgreSQL real em PGlite com papéis anon/authenticated e dois sujeitos distintos, RLS, RPC, controle de versão, fotos, importação e falha de conexão; teste em Chromium com sessões simuladas em contextos independentes, login, importação consentida, look em outro navegador, conflito, troca/saída de conta e modo local. A autenticação Google e o banco Supabase hospedado **ainda não foram testados ao vivo**; dependemos do provisionamento e das credenciais públicas do projeto. O teste browser não substitui uma validação em aparelhos reais.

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
- Login Google de perfil local quando não configurado; integração Supabase Auth e persistência privada preparada para ativação (0.8.0).
- Agenda Google com autorização de leitura e planejamento de looks; amigos ainda sem backend.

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
- **Limites do modo local:** sem a ativação da nuvem 0.8.0 ou sem autenticação, o armazenamento permanece neste navegador/origem, sujeito a políticas de quota, privacidade e limpeza do navegador. A importação do arquivo GLB pessoal não é persistida; o botão de salvar não anuncia que salvou um GLB importado. A versão 0.7.0 restaura looks completos usando os avatares Vesti compatíveis; a simulação de camadas e o GLB importado não são persistidos. O provisionamento do backend e os ajustes corporais individuais por avatar permanecem etapas a completar.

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
- Enquanto a configuração Supabase estiver vazia, o login Google identifica apenas o perfil local. Depois de provisionar a integração 0.8.0 conforme acima, a sessão do Supabase Auth habilita a base privada da conta.
- Google Calendar tem integração de leitura no frontend (depende de habilitar API e consentimento no projeto Google Cloud). Convites sociais e compartilhamento ainda não estão conectados. A sincronização de dados Vesti depende da ativação do projeto de nuvem.
- Visitantes e o protótipo sem configuração de nuvem continuam com dados locais; não atribua o perfil local Google a uma conta em nuvem.

## Arquitetura recomendada para produto
- Frontend: React + TypeScript + Vite ou Next.js; Three.js para renderização GLB.
- Avatar: MetaPerson/Avatar SDK como candidato para geração por foto. Confirmar termos, retenção de imagens, licença comercial e custo antes de contratar. Alternativa: fluxo próprio de criação/modelagem.
- Roupa 3D: produção/ajuste de peças em CLO3D e exportação GLB/GLTF; CLO documenta exportação de tecido/material em GLTF/GLB. Criar biblioteca de peças por tamanho e rig.
- Backend: Supabase Auth + PostgreSQL com RLS implementados na 0.8.0; projeto a provisionar. Storage privado e tabelas granulares são recomendados para uma escala maior.
- Agenda: Google Calendar API com OAuth token model e tokens em memória no frontend; backend e autorização de longo prazo para sincronização futura.
- Clima: Open-Meteo no protótipo; validar licença/atribuição e limites comerciais para produção.

## Próximos marcos
1. Validar qualidade do avatar gerado a partir de fotos reais voluntárias.
2. Definir política de privacidade, consentimento, exclusão e retenção das fotos.
3. Criar pipeline para roupa 3D, primeiro com algumas peças-modelo para validar caimento.
4. Implementar conta e persistência em nuvem.
5. Habilitar e validar Google Calendar com conta real (integração preparada na 0.10.0).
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

## Configurar somente o perfil Google local (modo sem nuvem)
1. No Google Cloud Console, crie um cliente OAuth 2.0 do tipo **Aplicativo da Web** e configure a tela de consentimento.
2. Em **Origens JavaScript autorizadas**, adicione `https://guigox22.github.io` e, para desenvolvimento, `http://localhost:8000`.
3. Cole o Client ID público em `src/google-config.js`. Não adicione `client_secret`, senha nem token ao projeto.
4. Publique novamente. O usuário escolhe a conta e consente com o login Google; o Vesti mostra nome e e-mail no navegador.

O login de perfil acima sozinho não protege dados nem cria contas persistentes. Para autenticação real e dados sincronizados, siga a ativação Supabase 0.8.0 no início deste documento. Para Google Calendar, será necessária uma autorização de escopo específica.

### Compatibilidade WebGL
Se o navegador não conseguir criar um contexto WebGL, o app continua funcionando com prévia estática do avatar padrão, controles de configuração e salvamento local. As mudanças não são exibidas nessa prévia; a renderização e customização visual exigem WebGL.

### Vesti 0.25.0 — minigames com o personagem

Na aba Jogos > Minigames, o próprio personagem Studio, com suas roupas atuais, participa em três atividades dentro do Parque Vesti:

- **Caça aos Cristais:** seis cristais distribuídos aleatoriamente em pontos caminháveis; 80 segundos, coleta por proximidade, até 58 moedas e 92 XP.
- **Circuito Vesti:** sete portais em ordem, caminhada mais rápida, limite de 55 segundos; até 65 moedas e 95 XP, de acordo com o tempo. Pontuação apenas ao completar o circuito.
- **Jardim em Flor:** quatro canteiros, sem limite de tempo; aproxime-se e use Regar (E ou Espaço). As plantas crescem e florescem, com efeito de rega e movimento do avatar; 44 moedas e 65 XP na conclusão.

Joystick + câmera livre, WASD/setas, minimapa orientado pela câmera, pausa, reinício e resultado. A aba em segundo plano pausa a missão. O mapa 2D de emergência usa as mesmas coordenadas, obstáculos e regras. Passeio livre e tabuleiro clássico continuam disponíveis. Todos os jogos usam a mesma carteira, XP, loja e conquistas; recordes pessoais e vitórias são salvos em `avatarSettings.world.progress.missions` pela fila de autosave com revisão já existente. Contas antigas recebem valores padrão sem perder itens ou moedas. Não é necessário migrar a tabela Supabase. Partidas em andamento não são persistidas; não há multijogador ou ranking público. A economia ainda é um protótipo client-side, não uma autoridade antifraude; validação server-side é necessária antes de oferecer trocas entre contas ou objetos com valor real.

Testes: `npm test` + `python tests/check_vesti.py`. O teste de geometria real usa Three r170 quando disponível, assim como os testes de exploração anteriores.

### Vesti 0.26.0 — jogos, raridades e itens de coleção

Três novos jogos no Parque Vesti (seis no total, além da trilha clássica):
- **Pesca no Lago:** quatro pontos de pesca; lance e recolha a linha quando o indicador entrar na zona verde. Ação fora da janela ou afastamento faz o peixe escapar. Limite 100 s; 100 moedas/135 XP ao completar.
- **Entregador Vesti:** recolha e transporte cinco encomendas até destinos marcados. O personagem carrega uma caixa em 3D; 95 s; 110 moedas/145 XP.
- **Desafio Aurora:** circuito avançado de 10 portais em 39 s, atravessando o parque e evitando obstáculos; 120 moedas/170 XP ao vencer, 15 de bônus até 36 s e 30 de bônus até 34,5 s. O teste de rota usa a mesma física e demonstra que o recorde mítico é alcançável.

A loja passa a ter 12 itens, com cinco raridades (comum, raro, épico, lendário e mítico), filtros de casa, personagem e coleção. Nove itens adicionais: Luminária Lunar, Tapete Nebulosa, Aquário Coral, Rastro Estelar, Halo Lunar, Troféu Aurora, Aura Aurora, Coroa Solar e Asas Cósmicas. Todos têm representação real no cenário 3D. Auras usam malhas originais, anéis, cristais e partículas leves com brilho aditivo, sem pipeline de bloom ou dependências externas. Pode experimentar temporariamente um efeito 3D antes de adquirir; a prévia não muda o estado salvo. Apenas uma aura especial e um tapete são ativos de cada vez; itens anteriores continuam na coleção.

Exemplos: Rastro Estelar custa 650 moedas, exige nível 8 e 5 vitórias de entrega. Coroa Solar custa 4.500 moedas, nível 35, 20 vitórias Aurora, recorde ≤36 s e 15 vitórias de entrega. Asas Cósmicas custam 9.000 moedas, nível 65, 40 vitórias Aurora, recorde ≤34,5 s, 25 vitórias de pesca e 25 de entrega. Cada requisito é verificado na rotina de compra, não apenas na aparência da interface. O banco de dados e a fila de salvamento existentes preservam inventário, recordes, moedas e conquistas por conta. Sem dinheiro real, sorteios pagos, ranking público ou trocas. A economia continua client-side: antes de comercializar itens ou abrir trocas sociais, migrar a validação de partidas e transações para um backend autoritativo.

Validação: `npm test` (inclui rota Aurora, timing de pesca, entregas, compra, persistência, ambas as geometrias Studio e descarte de recursos), `python tests/check_vesti.py`.

### Vesti 0.27.0 — amigos, parque online e bate-papo privado

A aba Amigos usa o mesmo Supabase e identidade Google do personagem. Cadastre apelido social (não usamos o e-mail como nome público), copie seu código, envie pedido a outro jogador, aceite/recuse, remova ou bloqueie conexões. Apenas amizades aceitas compartilham presença e conversas. O parque online é uma sessão opcional separada de minigames individuais: movimento, orientação, visual Studio, broche, aura e aceno são sincronizados por RPC aproximadamente a cada 750 ms + latência de rede, com interpolação 3D e fallback 2D. O HUD informa o amigo selecionado e distância/direção. Presença expira para os amigos após 12 segundos sem comunicação. Um jogador por conta; até 12 amigos próximos renderizados, 40 conexões por conta. A interface conserva o joystick e a câmera livre. Chat privado: até 300 caracteres por mensagem, 50 mensagens recentes por conversa, polling de 2,5 s, envio limitado por servidor; texto simples, sem links automáticos. Bloqueio interrompe leitura e envio. Não há chat aberto, voz, trocas ou partidas cooperativas ainda.

Aplicação: executar as migrações aditivas `supabase/migrations/202612230001_vesti_social.sql` e `202612230002_vesti_chat.sql` no projeto existente. Elas não alteram documentos privados, tokens, configuração Google, moedas nem inventário. As tabelas sociais usam RLS e negam acesso direto às roles de cliente; funções autenticadas validam o proprietário e vínculos. O sistema é beta para grupos pequenos; antes de escalar, migrar a presença para WebSockets/Realtime com autorização por canal; implementar moderação e política de retenção, e validar economia no servidor antes de trocas.

Testes: `npm test`, `python tests/check_vesti.py`; testes SQL PGlite com três identidades e geometrias Three r170.

### 0.30.0 — Evolução de propriedade de 0 a 100
- Seis áreas independentes, cada qual com dez marcos (10, 20, …, 100). O dado persistido continua sendo o índice da etapa (1 = nível 10), preservando compras de versões anteriores. As moedas iniciais e preços já comprados não mudam.
- Casa: cabana → sobrado → residência colonial → solar → villa → mansão → palacete → palácio. Interior recebe acabamentos concomitantes; o piso walkable existente é preservado.
- Árvores, lago, campo, garagem e pet têm modelos próprios para cada marco, vegetação, fontes/carpa animadas, iluminação e decoração de alto nível. A garagem continua sem veículos funcionais.
- As partes de alto nível são geradas sob demanda e detalhes repetidos são agrupados em instâncias para reduzir chamadas de desenho. Colisões e mapa 2D acompanham o terreno.
- Compras usam somente moedas Vesti e salvam etapa e débito juntos. Não há novas cobranças reais nem mudança de schema.

### 0.31.0 — Propriedade Horizon e raças
- Casa 50 inclui garagem; 70–100 seguem a arquitetura contemporânea com vidro panorâmico. Garagens antigas compradas são preservadas, sem cobrança duplicada.
- Espaço pet deve ser construído antes do cachorro; nível do jogador (XP) 5 inicia a coleção; 11 raças desbloqueiam progressivamente e podem ser alternadas gratuitamente. Pets já adquiridos na versão anterior permanecem disponíveis.
- Áreas verdes e jardim desbloqueiam parcelas para construções futuras; árvores ornamentais anteriores reaproveitadas no cenário.
- Jet ski decorativo no lago 40. **Ideia futura:** minigame aquático exclusivo para quem desbloqueou o jet ski (não implementado nesta versão).

### 0.31.1 — Refinamento visual
- Garagem de vidro desde a Villa 70; cobertura Horizon detalhada e pelagens de raças refinadas sem obstruir os olhos.

### 0.31.2 — Ajuste de terraços
- Villa 80 ganha pergolado; ornamentos da cobertura Horizon ajustados abaixo do vidro.
