# Vesti Web — versão 0.4

Protótipo web responsivo com foco no provador 3D e na personalização híbrida.

## Avatar Vesti 01 — versão 0.4
- Personagem masculino padrão, com altura de referência de 1,80 m, 23 ossos e camiseta, jeans e botas independentes.
- Altere as três cores no provador ou selecione uma peça cadastrada no armário. As texturas mantêm seus detalhes; as cores escolhidas no armário têm prioridade.
- Escolha **Testar articulação dos braços** no seletor de movimento ou **Parado** para restaurar a pose neutra.
- O modelo editável está em `modelagem/vesti_avatar_01.blend`; o GLB utilizado pelo site em `src/assets/vesti_avatar_01.glb`. Ambos incorporam suas texturas. A prévia renderizada acompanha a modelagem.
- Os outros personagens, importação GLB, configurações do Google, tema escuro e armazenamento local foram mantidos.
- Limites: semirrealista, rig de prova sem articulação individual dos dedos ou expressão facial; as roupas do armário mudam cor, não geometria nem caimento. A anatomia sob as roupas é aproximada.
- Geometria de base adaptada de Realistic Human — Mint, indicado como CC0 no protótipo Vesti, https://mint.gg/free-3d-models/realistic-human .
- Como o projeto é publicado no GitHub Pages por workflow em main, os colaboradores devem atualizar sua cópia antes de iniciar alterações.

## Executar
Use um navegador moderno com internet (Three.js e addons por CDN). Execute um servidor local na raiz do repositório:

```bash
python -m http.server 8000 --bind 127.0.0.1
```
Acesse `http://localhost:8000`.

## Implementado nesta versão
- Interface web responsiva para desktop e celular.
- Cena 3D com Three.js: iluminação, câmera orbital, zoom e manequim procedural de demonstração.
- Importação de avatar pessoal em `.glb` ou `.gltf` pelo usuário.
- Controles manuais de tom de pele, proporção, altura visual e cores demonstrativas (aplicados ao manequim procedural; não alteram blendshapes de um GLB externo).
- Upload local de fotos de referência (prévia local, sem transmissão).
- Cadastro de peças com categoria, cor, estilo, estação e foto.
- Persistência local do catálogo e looks via `localStorage`.
- Seleção de peças para compor e salvar looks.
- Consulta de clima Open-Meteo com localização opcional e fallback São Paulo.
- Login de perfil com Google Identity Services, condicionado a configurar um OAuth Client ID público.
- Telas de agenda e amigos preparadas, ainda sem backend.

## Limitações / o que não está conectado
- Geração automática de avatar a partir de fotos: não ativada. MetaPerson oferece criação a partir de selfie e exportação GLB, mas integração empresarial/iframe/API depende de credenciais e plano elegível. Nunca inserir client secret no navegador.
- A importação de GLB mostra o avatar, mas controles de corpo/pele não modificam automaticamente modelos externos; isso requer rig/blendshapes compatíveis e mapeamento.
- As roupas do catálogo ainda são imagens e metadados. Vestir fisicamente o avatar requer assets 3D (GLB/GLTF), rigging/skin weights ou sistema de garment fitting, tamanhos e compatibilidade com o avatar. Uma foto 2D não se transforma automaticamente em roupa 3D fiel.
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

## Avatar padrão e licença
- Avatar masculino alternativo: Casual Walker, GLB LOD1 (8.999 triângulos, ~656 KB), de Tevy, licença CC0 1.0. Arquivo local em `src/assets/casual-walker-lod1.glb`; URL de origem fixada: https://tevy.dev/models/casual-walker/v1/lod1.glb.
- O Casual Walker vem vestido (moletom, jeans e tênis) e possui rig humanoide e animação idle. As opções manuais de pele/cabelo/corpo continuam disponíveis no manequim demonstrativo, acessado pelo botão “Manequim manual”; elas não deformam o GLB.
- Arquivo de origem descartado da integração: base male Innerscene sem roupas/cabelo. Não é usado nem exibido.
- Avatar feminino demonstrativo: Hiker, GLB LOD1 da Tevy, licença CC0 1.0, em src/assets/hiker-lod1.glb (8.999 tris, cerca de 600 KB). Fonte: https://tevy.dev/models/hiker
- O provador permite escolher o Vesti Avatar 01, os modelos alternativos masculino/feminino, ajustar silhueta e altura, testar animações e salvar as configurações localmente. Cabelo, barba e tom de pele são opções do manequim manual; os modelos prontos mantêm os detalhes originais.

## Conferência de integração (0.4)
- Sintaxe JS e referências de IDs conferidas.
- GLB testado com o GLTFLoader Three.js 0.170.0: 29 malhas skinned, 23 ossos, categorias de roupa presentes, dimensões e texturas incorporadas.
- Teste de recolorir/restaurar materiais, clonar instâncias e deformar o braço passou em Node com decodificação das imagens. Os controles HTML/CSS ainda precisam de validação visual em navegador real; não se presume validação em iPhone.
- Rode `python tests/check_vesti.py` na raiz para checar a estrutura do avatar e os arquivos de integração.

## Publicar no celular
Este projeto é um site estático e pode ser publicado pelo GitHub Pages. O workflow em .github/workflows/deploy-pages.yml publica cada atualização enviada à branch main. No primeiro envio, habilite Pages em Settings → Pages → Build and deployment → GitHub Actions. O endereço ficará no formato https://guigox22.github.io/vesti-web/.
O site publicado é público na internet. O catálogo e as fotos de referência continuam no armazenamento local do navegador; não inclua dados privados no código.

## Configurar login Google
1. No Google Cloud Console, crie um cliente OAuth 2.0 do tipo **Aplicativo da Web** e configure a tela de consentimento.
2. Em **Origens JavaScript autorizadas**, adicione `https://guigox22.github.io` e, para desenvolvimento, `http://localhost:8000`.
3. Cole o Client ID público em `src/google-config.js`. Não adicione `client_secret`, senha nem token ao projeto.
4. Publique novamente. O usuário escolhe a conta e consente com o login Google; o Vesti mostra nome e e-mail no navegador.

Para autenticação de verdade com sessão, dados sincronizados e acesso a APIs Google, o Vesti precisa de backend e validação do token. O login de perfil acima sozinho não protege dados nem cria contas persistentes.
