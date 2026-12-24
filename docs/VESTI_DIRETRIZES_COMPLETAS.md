# Vesti — Diretrizes de produto, arquitetura, dados e produção 3D

**Versão do documento:** 1.0 · **Data:** 22/12/2026 · **Estado:** especificação proposta para implementação.

**Referência de código:** `guigox22/vesti-web`, main `3becd87306b9e0d5befba1880c5cfe9a502edce0`. A investigação funcional anterior usou `4582808`; o commit novo acrescenta fallback de WebGL e passou no teste estrutural existente. Seu fallback ainda precisa de validação funcional específica.

**Objetivo:** orientar a passagem de um protótipo local para um produto confiável de guarda-roupa e provador 3D, com avatar semirrealista montado no editor ou iniciado a partir de foto.

**Como usar:** este arquivo especifica o que corrigir e criar, onde implementar, regras técnicas, dependências e critérios de aceite. Não representa infraestrutura instalada, integrações concluídas ou qualidade já comprovada. Este arquivo é versionado em `docs/VESTI_DIRETRIZES_COMPLETAS.md`; atualizar decisões e evidências ao implementar.

As instruções do usuário e o `AGENTS.md` aplicável continuam regendo o trabalho. Nenhuma recomendação aqui substitui autorização para contratação, envio de fotos a terceiros, publicação ou alteração de acesso.

## Índice

1. [Escopo, prioridades e definição de pronto](#1-escopo-prioridades-e-definição-de-pronto)
2. [Diagnóstico e correções existentes](#2-diagnóstico-e-correções-existentes)
3. [Arquitetura recomendada](#3-arquitetura-recomendada)
4. [Onde criar cada componente](#4-onde-criar-cada-componente)
5. [Modelo de dados e integridade](#5-modelo-de-dados-e-integridade)
6. [Contratos de API, arquivos e eventos](#6-contratos-de-api-arquivos-e-eventos)
7. [Migração, sincronização e operação offline](#7-migração-sincronização-e-operação-offline)
8. [Biblioteca de pré-modelos e licenças](#8-biblioteca-de-pré-modelos-e-licenças)
9. [Contrato de avatar, anatomia e realismo](#9-contrato-de-avatar-anatomia-e-realismo)
10. [Editor manual](#10-editor-manual)
11. [Criação por foto](#11-criação-por-foto)
12. [Roupas, camadas e caimento](#12-roupas-camadas-e-caimento)
13. [Blender no servidor](#13-blender-no-servidor)
14. [Fila, falhas e publicação de resultados](#14-fila-falhas-e-publicação-de-resultados)
15. [Renderização web e desempenho](#15-renderização-web-e-desempenho)
16. [Jornadas, interface e acessibilidade](#16-jornadas-interface-e-acessibilidade)
17. [Conta, privacidade e segurança](#17-conta-privacidade-e-segurança)
18. [Clima, agenda, recomendações e social](#18-clima-agenda-recomendações-e-social)
19. [Testes e validação de qualidade](#19-testes-e-validação-de-qualidade)
20. [Entrega, ambientes e operação](#20-entrega-ambientes-e-operação)
21. [Custos e capacidade](#21-custos-e-capacidade)
22. [Plano de execução e matriz de cobertura](#22-plano-de-execução-e-matriz-de-cobertura)
23. [Decisões pendentes e revisão contínua](#23-decisões-pendentes-e-revisão-contínua)
24. [Fontes e evidências](#24-fontes-e-evidências)

## 1. Escopo, prioridades e definição de pronto

### 1.1 O produto a construir

A pessoa cria uma representação de si, registra as roupas que possui, experimenta combinações, salva looks reproduzíveis e planeja seu uso. O produto pode ampliar essa jornada com clima, agenda e compartilhamento privado.

Requisitos confirmados: comunicação pt-BR; aparência semirrealista; editor manual; investigação e implementação condicionada de criação por foto; melhoria da modelagem de dados; rapidez apoiada em pré-modelos. As imagens atuais são testes e não definem os assets finais.

Recomendação de primeira versão utilizável: conta, avatar editável, armário, provador e looks completos; geração por foto entra após prova de compatibilidade. Agenda e social continuam no plano, com entregas próprias, sem ficarem confundidos com funcionalidades já prontas.

### 1.2 Três níveis distintos de fidelidade

| Nível | Entrega | Condição para anunciar |
|---|---|---|
| Representação visual | Avatar semirrealista e peça aproximada por categoria, cor e forma | Aprovação visual e indicação clara das aproximações |
| Personalização de aparência | Rosto, cabelo e proporções reconhecíveis, com edição posterior | Teste com participantes e resultados completos em 3D |
| Caimento físico/tamanho | Estimativa de ajuste de tecido ao corpo | Medidas, propriedades do tecido, moldes, sistema de fitting e validação contra peças reais |

Uma selfie não estabelece medidas completas do corpo. Uma foto de roupa não estabelece automaticamente molde, elasticidade ou comportamento do tecido. O produto deve informar quais níveis realmente entrega. A menção antiga a “80% de fidelidade” não é um critério utilizável sem definir o que é comparado e como é medido.

### 1.3 Regras de execução

- **DEVE:** condição de implementação ou liberação do escopo indicado.
- **RECOMENDADO:** escolha técnica de referência; alternativa exige justificativa registrada.
- **EXPERIMENTO:** hipótese a testar; não anunciar como capacidade existente.
- **P0:** integridade, acesso, falha bloqueante ou impedimento para processar dados reais.
- **P1:** jornada principal de produto.
- **P2:** expansão e refinamento após a base funcionar.

Cada entrega deve conter implementação, migração quando aplicável, teste pertinente, evidência de execução e documentação de limitações. Um teste estático, uma imagem bonita e um mock não comprovam o fluxo completo.

## 2. Diagnóstico e correções existentes

### 2.1 Situação da base

Há uma SPA estática em HTML/CSS/JavaScript, Three.js por CDN, dois avatares GLB modulares, edição de variantes/cores, armário e looks locais. Não há backend, banco remoto, geração de avatar por foto ou integração real de agenda/social.

Os avatares usam arquivos Blender/GLB previamente produzidos; não existe um gerador anatômico no navegador. A 0.5 tem 23 ossos e 128 malhas por modelo, sem morph targets nos GLBs. A troca de cabelo/roupa é real; a silhueta e a altura ainda são escalas globais. A fonte feminina examinada também não tinha shape keys.

O commit `3becd87` acrescentou prévia estática para ausência de WebGL. Isso deve ser preservado, revisado e testado, incluindo falhas diferentes nos dois visualizadores e perda do contexto depois da inicialização.

### 2.2 Lista de correções que não pode desaparecer na migração

| ID | Problema e ação necessária | Local atual → destino | Aceite mínimo |
|---|---|---|---|
| FIX-01 | Tratar JSON inválido, null, tipo incorreto, campos ausentes e versões antigas; preservar material recuperável | `src/app.js` inicialização → `apps/web/src/lib/storage/` | Dados inválidos não derrubam navegação; recuperação identifica o que preservou |
| FIX-02 | Confirmar gravação antes de mudar estado/fechar formulário/anunciar sucesso | `persistWardrobe`, formulário → serviço de armário e repositório | Erro de quota/rede mantém formulário e estado confirmado anterior |
| FIX-03 | Remover cópias de fotos dentro de looks | `save-combination`, `renderLooks` → entidades de look | Fotos armazenadas uma vez e referenciadas |
| FIX-04 | Guardar composição completa e permitir vestir novamente | looks → `features/looks/` e `modules/looks/` | Look reaplicado após reload restaura avatar, versões, peças, cores e camadas |
| FIX-05 | Vincular peça cadastrada à representação 3D correta | armário/provador → templates e representações | Camiseta não recolore silenciosamente um moletom selecionado sem relação |
| FIX-06 | Persistir modelo importado, exibir origem correta e validar antes de substituir o atual | handler `model-file` → importação e assets | Arquivo inválido preserva o avatar anterior; arquivo aceito reaparece após login/reload |
| FIX-07 | Tornar ajustes individuais por avatar/revisão, com limites e esquema | avatar settings → avatar revisions | Trocar de avatar não sobrescreve parâmetros do outro |
| FIX-08 | Corrigir cabeçalho, textos, controles e scroll mobile | `src/style.css`, `index.html` → layout e componentes | Sem transbordamento em 320/390/768 px e zoom de texto |
| FIX-09 | Corrigir configuração OAuth e estabelecer sessão real | `google-config.js`, callback → auth | Login e autorização de dados testados no ambiente correto |
| FIX-10 | Liberar recursos 3D/URLs e tratar carregamentos concorrentes | viewer → gerenciador de cena/assets | Alternância repetida estabiliza recursos; resposta antiga não troca avatar atual |
| FIX-11 | Tratar indisponibilidade de CDN/WebGL/clima sem perder o armário | bootstrap e viewer → inicialização modular | Falha no 3D não impede cadastrar, consultar ou exportar dados |
| FIX-12 | Executar checks e testes necessários antes de publicar | workflow Pages → CI/CD | Falha de testes bloqueia deploy; rollback possui procedimento |

FIX-01/02/03 têm reprodução isolada registrada. FIX-08 e o erro de origem Google foram observados em navegador. Parte dos demais achados é análise de código ou lacuna funcional; seus testes de reprodução ainda devem ser criados. A ausência de uma integração não equivale a afirmar que um serviço externo falhou.

A branch `codex/corrigir-persistencia-avatar-mobile`, checkpoint `13aa9dc`, está incompleta. Não aplicar seu diff integral: foi iniciado sobre 0.4, contém integração de avatar inacabada e normalização incompatível com a customização modular nova. Aproveitar apenas mudanças revisadas e testadas sobre a main atual.

## 3. Arquitetura recomendada

### 3.1 Escolha de referência

Recomendo um **backend modular único para o domínio**, com processos separados para API, filas e Blender. Essa separação permite escalar processamento 3D sem multiplicar os serviços de negócio prematuramente.

| Camada | Tecnologia proposta | Motivo e limite |
|---|---|---|
| Web | React + TypeScript + Vite | Organização da SPA/editor, tipagem e build; migração incremental do código atual |
| 3D interativo | Three.js encapsulado em módulo próprio | Reaproveitar motor atual; componentes não devem gerenciar recursos de GPU dispersamente |
| API | Fastify + TypeScript + JSON Schema/TypeBox | Contratos de entrada/saída compartilhados e módulos claros |
| Dados | PostgreSQL gerenciado | Relações, transações, integridade e autorização por linha |
| Identidade/arquivos | Supabase Auth e Storage como opção inicial | Reduzir operação de identidade e arquivos; preservar limites de autorização e contratos portáveis |
| Consultas SQL | Camada de repositórios com biblioteca mantida; migrações SQL versionadas | Uma autoridade para migrações; transações explícitas e consultas parametrizadas |
| Fila | pg-boss sobre PostgreSQL | Fila durável no conjunto já operado; revisar versão/compatibilidade no setup |
| Processamento | Worker Node para orquestração + Blender/Python em container isolado | API responde rápido; execução pesada assíncrona e com orçamento |
| Cache local | IndexedDB | Rascunhos, fotos locais e outbox; servidor é autoridade após autenticação |
| Entrega de assets | Object storage e CDN com política apropriada | Catálogo público licenciado separado de fotos/avatares privados |
| Observabilidade | OpenTelemetry e backend de logs/métricas/erros | Correlação entre pedido, job, tentativa e asset; sem fotos/tokens em logs |

São recomendações, não dependências já instaladas. Escolher versões suportadas e fixá-las em lockfiles, imagens e manifesto de ambiente. “Latest” sem pinning não serve como configuração de produção.

Fastify oferece validação/serialização por esquema; esquemas devem ser definidos pelo aplicativo, não recebidos arbitrariamente do usuário. [Fastify — contratos](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/).

pg-boss é uma fila baseada em PostgreSQL. Mesmo com as garantias da fila, chamadas a provedores e publicação de arquivos precisam de idempotência própria. [pg-boss](https://github.com/timgit/pg-boss).

### 3.2 Topologia

```mermaid
flowchart LR
    WEB[Web e editor] --> API[API modular]
    WEB --> AUTH[Identidade]
    API --> DB[(PostgreSQL)]
    API --> OBJ[(Arquivos privados e catálogo)]
    DB --> OUT[Outbox e dispatcher]
    OUT --> Q[Fila durável]
    Q --> WORK[Orquestrador de jobs]
    WORK --> BL[Blender isolado]
    WORK --> PROV[Provedor por foto]
    BL --> STAGE[Resultados em staging]
    PROV --> STAGE
    STAGE --> QA[Validação e aprovação]
    QA --> OBJ
    QA --> DB
    OBJ --> WEB
```

Autorização deve existir na API e no acesso a dados/arquivos. Jobs não são endpoints públicos de execução de código. Serviços externos recebem apenas as entradas estritamente necessárias e autorizadas.

### 3.3 Distribuição do trabalho

- Navegador: seleção de pré-modelos, morphs suportados, cores, composição, câmera e rascunho. Resposta interativa sem chamar Blender a cada slider.
- API: identidade, regras, autorização, persistência, emissão de permissões de upload, criação de jobs e consulta de estado.
- Worker: baixar entradas autorizadas, preparar ambiente, executar etapas, validar e publicar revisões imutáveis.
- Blender: operações de modelagem/rig/fitting preparadas, baking quando necessário, exportação e prévias. Não gera sozinho uma pessoa a partir de uma fotografia.
- Provedor/modelo de reconstrução: tarefa específica de foto→geometria/parametrização; compatibilidade e custos são avaliados separadamente.

## 4. Onde criar cada componente

Todos os caminhos abaixo são relativos à raiz de `vesti-web`. Eles são **destinos propostos**, não arquivos já existentes.

```text
apps/
  web/src/
    features/{auth,avatar,wardrobe,looks,calendar,social,settings}/
    viewer/{scene,assets,materials,rig,interaction,quality}/
    lib/{api,storage,sync,telemetry}/
    components/                 # formulários e acessibilidade
  api/src/
    modules/{auth,profiles,assets,avatars,wardrobe,looks,jobs}/
    modules/{calendar,social,recommendations,privacy,admin}/
    plugins/                   # autenticação, limites, logs, erros
  workers/src/
    dispatcher/                # outbox → fila
    jobs/                      # ingestão, avatar, fitting, exportação, exclusão
    providers/                 # adapters de serviços externos
    execution/                 # limites e execução do container Blender
packages/
  contracts/                   # schemas, OpenAPI e eventos versionados
  domain/                      # regras sem dependência de DOM/servidor
  db/                          # repositórios SQL e unidade de trabalho
  asset-manifest/              # contrato do catálogo e validação
  config/                      # ambiente validado; sem segredos versionados
pipelines/blender/
  run_job.py
  build_avatar.py
  fit_garments.py
  validate_asset.py
  export_gltf.py
  render_previews.py
assets/catalog/
  manifests/                   # metadados e versões em Git
  licenses/                    # prova de origem/licença por asset
  quality/                     # aprovação e relatórios das peças/base
supabase/migrations/            # fonte única de migrações SQL e políticas
infra/
  containers/{api,worker,blender}/
  deployment/
  monitoring/
  compose.yaml                 # desenvolvimento e integração
scripts/{migrate-legacy,ingest-assets,verify-environment}/
tests/{unit,integration,e2e,assets,security,performance,fixtures}/
docs/{architecture,contracts,adr,runbooks,quality}/
```

Fontes `.blend` e texturas de trabalho devem permanecer versionadas em armazenamento apropriado a binários grandes, por exemplo Git LFS ou object storage com manifesto e hash. Escolher um mecanismo e testar recuperação. `modelagem/` atual deve ser preservado como referência até a migração ser comprovada.

### 4.1 Mapeamento de responsabilidades

| Código atual | Destino funcional |
|---|---|
| Navegação e HTML das páginas | `apps/web/src/features/` e rotas |
| `createViewer`, mixers e controles | `apps/web/src/viewer/scene/` |
| Preparação e liberação de GLB | `apps/web/src/viewer/assets/` |
| `vesti-avatar.js` | Adaptador do catálogo em `viewer/rig/` e regras em `packages/domain/` |
| `loadWardrobe`, persistência e looks | Repositórios locais + API + domínio |
| Formulários e busca | Features de armário/looks |
| Google e clima | Módulos auth e integrações com contratos próprios |
| Teste Python atual | Mantido inicialmente, ampliado em `tests/assets/` |
| Workflow Pages | Preservar histórico; substituir pela entrega do conjunto de ambientes quando o backend existir |

A migração deve manter uma jornada funcionando a cada etapa. Evitar reconstruir todas as telas e o motor 3D simultaneamente sem uma referência funcional.

## 5. Modelo de dados e integridade

### 5.1 Convenções obrigatórias

- Identificadores opacos estáveis; identidade externa mapeada para ID interno. Não usar email como chave permanente.
- `owner_id` nas entidades privadas; relações entre entidades do mesmo dono garantidas por constraints compostas e autorização.
- Timestamps UTC com fuso; unidade explícita para medidas: cm ou m, nunca números ambíguos.
- `version` para concorrência e `schema_version` para evolução do formato; são conceitos diferentes.
- Assets e revisões publicadas são imutáveis. Alterar gera nova revisão, sem quebrar looks anteriores.
- Arquivos binários no object storage; tabelas guardam referências e metadados. Não duplicar base64 em cada entidade.
- JSONB para parâmetros de aparência e receitas versionadas, com esquema e limites; relações e permissões continuam relacionais.
- Exclusão/arquivamento possuem regras explícitas; não usar cascata irrestrita sobre dados compartilhados ou históricos.

PostgreSQL permite impor unicidade, relacionamentos e restrições além do tipo do campo. Regras críticas devem sobreviver a uma segunda aplicação acessando o banco. [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).

### 5.2 Entidades do núcleo

| Entidade | Campos centrais propostos | Regras |
|---|---|---|
| `profiles` | id, auth_user_id, display_name, locale, timezone, created_at | Um perfil por identidade interna; nome não é autorização |
| `consents` | owner_id, purpose, policy_version, provider, granted_at, revoked_at | Histórico por finalidade; política jurídica definida antes da coleta |
| `assets` | id, owner_id ou catálogo público, kind, storage_key, mime, bytes, hash, status, license_id, retention_until | Chave gerada no servidor; estado ready somente após validação |
| `asset_derivatives` | source_asset_id, result_asset_id, pipeline_version, purpose | Thumbnail, textura reduzida e GLB mantêm linhagem |
| `avatar_bases` | id, version, rig_version, topology_version, manifest_asset_id, parameter_schema | Base aprovada e imutável; conjunto de capabilities explícito |
| `avatars` | id, owner_id, name, source, current_revision_id, archived_at | Instância da pessoa; source manual/photo/imported |
| `avatar_revisions` | id, avatar_id, owner_id, revision, base_version_id, appearance_json, measurements_json, manifest_asset_id | Parâmetros validados contra a base; medidas opcionais e não inferidas como fatos |
| `garment_templates` | id, category, slot, layer_class, name | Tipo de peça reutilizável do catálogo |
| `garment_template_versions` | template_id, version, rig_version, manifest_asset_id, supported_morphs | Geometria e compatibilidade versionadas |
| `compatibility_rules` | base_version, garment_version, body_region_masks, constraints, qa_report_id | Combinação não validada é bloqueada ou identificada como experimental |
| `wardrobe_items` | id, owner_id, name, category, size_label, attributes_json, representation_version_id, version, archived_at | Roupa possuída pela pessoa, distinta do template 3D |
| `wardrobe_item_media` | owner_id, wardrobe_item_id, asset_id, role, sort_order | Fotos referenciadas; múltiplas vistas opcionais |
| `looks` | id, owner_id, name, current_revision_id, visibility, archived_at | Privado por padrão |
| `look_revisions` | id, look_id, owner_id, revision, avatar_revision_id, outfit_schema_version, render_recipe_json | Snapshot lógico reproduzível, sem cópia de fotos |
| `look_items` | look_revision_id, owner_id, wardrobe_item_id, template_version_id, slot, layer, material_overrides | Mais de uma camada quando suportada; relação deve pertencer ao dono |

### 5.3 Entidades de execução e expansão

| Entidade | Finalidade |
|---|---|
| `generation_jobs` | Dono, tipo, entradas por referência, provider, estado, consentimento aplicável, idempotency key, orçamento, resultado e erro |
| `job_attempts` | Tentativa, lease/fencing token, heartbeat, versões do ambiente, duração, consumo e motivo de término |
| `outbox_events` | Publicação confiável de eventos após transação de negócio |
| `usage_ledger` | Reserva, confirmação e ajuste do consumo; não é um processador de pagamento |
| `provider_connections` | Referência protegida às credenciais OAuth e estado de autorização |
| `calendar_event_refs`, `look_schedules` | Referência de evento, fuso, versão e look planejado; minimizar detalhes copiados |
| `friendships`, `look_shares`, `share_members` | Convite aceito, escopo, destinatários, revogação e expiração |
| `comments`, `reactions`, `notifications` | Somente na fase social, sujeitos às mesmas permissões e bloqueios |
| `data_export_requests`, `deletion_requests` | Estado e evidência de exportação/exclusão |
| `audit_events` | Operações administrativas e de autorização, sem conteúdo privado desnecessário |

Não criar todas as tabelas antes de implementar seus módulos. A definição serve para evitar incompatibilidades futuras; as migrações devem acompanhar entregas concretas.

### 5.4 Relacionamentos

```mermaid
erDiagram
    PROFILE ||--o{ AVATAR : possui
    AVATAR ||--|{ AVATAR_REVISION : versiona
    AVATAR_BASE ||--o{ AVATAR_REVISION : suporta
    PROFILE ||--o{ WARDROBE_ITEM : possui
    WARDROBE_ITEM ||--o{ ITEM_MEDIA : referencia
    ASSET ||--o{ ITEM_MEDIA : fornece
    GARMENT_VERSION ||--o{ WARDROBE_ITEM : representa
    PROFILE ||--o{ LOOK : salva
    LOOK ||--|{ LOOK_REVISION : versiona
    AVATAR_REVISION ||--o{ LOOK_REVISION : apresenta
    LOOK_REVISION ||--|{ LOOK_ITEM : contem
    WARDROBE_ITEM ||--o{ LOOK_ITEM : participa
```

### 5.5 Invariantes e índices

1. Unicidade de `(owner_id, operation, idempotency_key)` para pedidos repetíveis; mesmo identificador com payload diferente deve ser rejeitado.
2. FK composta usando `owner_id` onde a relação for privada; não aceitar referência a peça/avatar/asset de outro dono.
3. `UNIQUE(avatar_id, revision)` e `UNIQUE(look_id, revision)`; ponteiro para revisão atual atualizado em transação.
4. Índices em dono + data/estado e em FKs usadas; paginação por cursor. Busca textual só ganha índices/serviço adicional depois da necessidade medida.
5. Regras para slot/camada, cores, parâmetros numéricos finitos e tamanho dos JSONs.
6. Arquivar peça preserva looks históricos; excluir uma foto privada remove seus derivados e referências conforme política, sem depender de cópia escondida em snapshot.
7. Atualização de catálogo não substitui silenciosamente versões já usadas. Migração de aparência deve ser explícita e reversível.
8. Referências a templates públicos não autorizam acesso a fotos privadas vinculadas pelo usuário.
9. Criar look e itens de sua primeira revisão em uma única transação. Falha parcial não deixa look incompleto.
10. Estado `ready` exige manifest e objetos existentes e validados. Um job terminado não basta se o arquivo foi perdido.
11. A receita do look grava os valores visuais resolvidos no momento do salvamento, além das referências. Mudar depois a cor/nome de uma peça do armário não altera silenciosamente a aparência de uma revisão histórica.
12. O modelo de permissão é validado em relações e derivados: revogar uma foto/avatar privado não deixa seu thumbnail ou GLB acessível por um look antigo.

### 5.6 Esquema de aparência

O contrato deve incluir: versão do schema; base/rig/topologia; origem; valores limitados de morphs; cor de pele e material; cabelo e cor; barba quando suportada; olhos; seleção de peças; acessórios; pose; limitações conhecidas.

Evitar um campo genérico `shape` como substituto de anatomia. Medidas reais, escolhas artísticas e inferências do provedor ficam separadas. Não inferir raça, saúde ou outras características sensíveis como atributos do perfil.

## 6. Contratos de API, arquivos e eventos

### 6.1 API de referência

| Grupo | Operações propostas | Contrato essencial |
|---|---|---|
| Identidade | sessão atual, sair, excluir conta | Sessão validada; troca de usuário limpa cache privado anterior |
| Perfil | ler/editar preferências | Locale/fuso e concorrência por versão |
| Assets | solicitar upload, confirmar upload, consultar, excluir | Upload temporário não vira arquivo publicável automaticamente |
| Avatares | listar, criar manual, criar por foto, revisar, consultar capabilities, arquivar | Base/rig e esquema explícitos |
| Importação | importar GLB, acompanhar validação | Resultado pode ser “visualização apenas”, sem edição/fitting |
| Catálogo | bases, peças, variantes, compatibilidade | Respostas versionadas, sem conteúdo privado |
| Armário | listar, criar, editar, arquivar, anexar mídia | Validação compartilhada e autorização por item |
| Looks | listar, criar revisão, reaplicar, arquivar | Receita reproduzível e tratamento de item indisponível |
| Jobs | criar, consultar, cancelar, repetir quando permitido | `202` com ID; estado real; sem percentual inventado |
| Integrações | conectar, consultar estado, desconectar | Permissões incrementais e revogação |
| Privacidade | exportar dados, consultar exclusão | Pedido assíncrono com arquivo privado e prazo informado |

Descrever rotas em OpenAPI gerada dos contratos. Usar códigos coerentes: erro de entrada, sem sessão, sem permissão, recurso ausente, conflito de versão, limite excedido e indisponibilidade. Respostas incluem código estável, mensagem pt-BR adequada, `request_id` e indicação de retry quando aplicável; nunca stack trace ou segredo.

### 6.1.1 Rotas mínimas propostas

A implementação deve usar o prefixo `/v1`, contratos por rota e paginação por cursor. Nomes abaixo são proposta de interface, sem afirmar que endpoints já existem.

| Método e rota | Resultado esperado |
|---|---|
| `GET /v1/me` | Perfil e capabilities da sessão validada |
| `POST /v1/uploads` | Asset pendente e permissão limitada de upload |
| `POST /v1/uploads/:id/complete` | Confirma ingestão; pode devolver job de validação |
| `GET /v1/catalog/avatar-bases` | Bases e versões aprovadas |
| `GET /v1/catalog/garments` | Templates compatíveis com a base solicitada |
| `POST /v1/avatars` | Instância manual vinculada à base |
| `POST /v1/avatars/:id/revisions` | Nova revisão validada, com versão esperada |
| `POST /v1/avatar-photo-jobs` | Job idempotente com referências de entrada e orçamento |
| `POST /v1/avatar-import-jobs` | Job de importação e avaliação de capabilities |
| `GET/POST /v1/wardrobe-items` | Consultar/criar peças sem copiar arquivos no payload |
| `PATCH /v1/wardrobe-items/:id` | Atualizar metadados ou arquivar com concorrência controlada |
| `GET/POST /v1/looks` | Consultar/criar look e sua revisão inicial |
| `POST /v1/looks/:id/revisions` | Gravar nova receita reproduzível |
| `GET /v1/jobs/:id` | Estado autorizado, etapas e ações recuperáveis |
| `POST /v1/jobs/:id/cancel` | Cancelamento idempotente, sujeito ao estado real |
| `POST /v1/privacy/exports` | Exportação privada assíncrona |
| `POST /v1/privacy/deletion-requests` | Processo de exclusão após autenticação/confirmação apropriadas |

Cargas de trabalho pesadas devolvem `202` e um job consultável, sem manter a conexão HTTP aberta pelo tempo do processamento. ID de terceiro na URL não concede acesso. Criar testes de contrato para esses caminhos e as rotas adicionadas nas fases seguintes.

### 6.2 Upload e ingestão

1. Autenticar, conferir finalidade/dono e orçamento antes de conceder upload.
2. API cria registro pendente e chave opaca, com limite de bytes e formatos.
3. Cliente envia para área privada de quarentena usando permissão de curta duração.
4. Confirmação verifica objeto real, assinatura do arquivo, bytes, dimensões, integridade e vínculo ao pedido.
5. Imagem é decodificada e normalizada; tratar orientação EXIF e remover metadados de localização dos derivados.
6. GLB passa por validação estrutural, budgets, extensões e isolamento de processamento.
7. Rejeitados recebem estado e ação recuperável. Arquivos órfãos expiram por rotina de limpeza.

Não confiar apenas na extensão ou `Content-Type` declarado. Definir limites de pixels descomprimidos e tempo de decodificação, além do tamanho de upload. [OWASP — upload de arquivos](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

Para começar, aceitar JPG/PNG/WebP para fotos; AVIF/HEIC somente quando a cadeia de decodificação e o aparelho-alvo forem verificados. Para 3D, preferir GLB autocontido; suporte a glTF com arquivos externos exige seleção conjunta, resolução local controlada e bloqueio de URLs externas arbitrárias.

### 6.3 Manifest de asset

**Exemplo de contrato proposto; os identificadores abaixo são ilustrativos.**

```json
{
  "schemaVersion": 1,
  "assetId": "catalog-avatar-a",
  "assetVersion": "1.0.0",
  "kind": "avatar-base",
  "rigVersion": "vesti-humanoid-1",
  "topologyVersion": "body-a-1",
  "units": "meters",
  "upAxis": "Y",
  "forwardAxis": "+Z",
  "capabilities": {"bodyMorphs": true, "faceMorphs": true, "wardrobe": true},
  "lods": [{"level": 0, "assetRef": "approved-object-id", "triangles": 45000}],
  "parameterSchemaRef": "appearance-body-a-v1",
  "compatibilitySet": "body-a-garments-v1",
  "licenseRecordRef": "license-record-id",
  "pipelineVersion": "pipeline-1",
  "qaReportRef": "qa-report-id"
}
```

Valores geométricos são metadados medidos pelo pipeline, não preenchidos por estimativa. O schema real também deve especificar texturas, materiais, masks, hash, bytes e parâmetros suportados. Usar referências opacas para privados; não versionar URLs assinadas que expiram.

### 6.4 Eventos

Nomes versionados e payload mínimo, por exemplo `asset.validated.v1`, `avatar.revision_ready.v1`, `look.saved.v1`, `job.failed.v1`, `privacy.deletion_requested.v1`. Eventos carregam IDs, versão e correlação; fotos, tokens e snapshots extensos não devem viajar pela fila.

## 7. Migração, sincronização e operação offline

### 7.1 Migração dos dados atuais

1. Identificar versão e ler `vestiWardrobe`, `vestiLooks` e `vestiAvatarSettings` com acesso ao storage protegido contra falhas.
2. Preservar backup recuperável antes de transformar; registrar contagens, erros e mapeamento de IDs.
3. Validar arrays, registros, categorias e campos; itens irrecuperáveis não derrubam toda a migração.
4. Converter fotos em arquivos/referências; deduplicação limitada ao dono/finalidade, sem comparação pública entre pessoas.
5. Converter snapshots antigos de looks, preservando peças históricas válidas e evitando criar cópias desnecessárias.
6. Migrar `vesti` e `vesti_female`, `customizations`, cabelo, acessórios, cores e pose. Não reaplicar normalizadores da 0.4 que descartem os campos novos.
7. Confirmar a transação local; depois importar para a conta com IDs estáveis e idempotência. A associação do armário local à conta exige escolha clara da pessoa, especialmente em aparelho compartilhado.
8. Conferir contagens e mídia e só então oferecer limpeza dos dados antigos. Não apagar o backup como efeito colateral de uma falha.

### 7.2 Sincronização

- IndexedDB guarda entidades, rascunhos e operações pendentes, com versão do servidor e estado de sincronização.
- Cada alteração possui ID estável. Reenvio após queda da conexão não cria uma segunda peça/look.
- A API aceita revisão esperada; conflito preserva o rascunho e permite recarregar ou reconciliar. Evitar “último a gravar sempre vence” para looks/avatar sem informar perda de edição.
- Arquivos têm upload resumível quando necessário; cancelar não publica registro incompleto.
- Troca de conta/logout invalida dados e URLs privadas na interface e na política de cache. A preferência de manter rascunho deve ser explícita.
- Cache público de catálogo pode persistir por versão. Cache privado não pode ser servido a outro usuário pelo service worker.
- Modo offline mostra dados locais e status “pendente”. Geração remota, agenda e social não devem aparentar ter sido concluídos offline.

## 8. Biblioteca de pré-modelos e licenças

### 8.1 Estratégia para velocidade

Manter um catálogo curado de bases, cabelos, roupas, calçados e acessórios já preparados e compatíveis. A pessoa inicia por uma base e ajusta parâmetros; a biblioteca é produzida antes, não reconstruída para cada visita.

- Catálogo inicial proposto: duas bases adultas bem trabalhadas, com variação de proporções; 4–6 cabelos incluindo texturas/cachos distintos; peças essenciais de cima, baixo, camada externa, calçados e alguns acessórios.
- A quantidade é ponto de partida, não requisito de compra. É preferível liberar um conjunto menor validado em todas as combinações suportadas.
- Cada entrada precisa de origem, licença, rig, topologia, materiais, masks, morphs, budgets, imagens de revisão e estado de aprovação.
- Separar catálogo comum de assets personalizados. Um avatar privado nunca entra no cache público por conveniência.
- Publicar base leve e carregar roupas/cabelos sob demanda; pré-carregar apenas próximas escolhas prováveis.

### 8.2 Fontes candidatas verificadas

| Fonte | Uso proposto | Condições |
|---|---|---|
| MakeHuman/MPFB, assets centrais | Candidato para bases humanas parametrizadas e preparação no Blender | A página de licença separa assets centrais CC0 de software GPL/AGPL. Verificar licença de cada pacote comunitário e o uso/modificação do software no servidor |
| Biblioteca própria do Vesti | Bases, roupas e corrective shapes com contrato comum | Produção artística e revisão; titularidade/licença documentadas |
| Poly Haven | HDRIs e materiais PBR de apoio | Catálogo publicado em CC0; selecionar resolução e acabamento adequados |
| Mint Realistic Human atual | Referência e protótipo existente | Fonte declara CC0; modelo estático não comprova anatomia/rig final adequados |
| MetaPerson/Avatar SDK | Candidato a fluxo por selfie e editor externo/integrado | Conta, credenciais, plano, contrato e compatibilidade ainda devem ser validados |
| Tripo ou outro gerador equivalente | Experimento de geometria/textura a partir de imagem | Saída deve passar por retopologia/rig/edição/fitting conforme necessário; não presumir compatibilidade |

Fontes: [MPFB](https://static.makehumancommunity.org/mpfb.html), [licença MakeHuman/MPFB](https://static.makehumancommunity.org/about/license.html), [Poly Haven](https://polyhaven.com/license), [Mint](https://mint.gg/free-3d-models/realistic-human), [MetaPerson](https://docs.metaperson.avatarsdk.com/getting_started/) e [Tripo](https://developers.tripo3d.ai/en/docs/introduction).

Modelos de marketplace, Mixamo, MetaHuman e bibliotecas comerciais **não estão pré-aprovados para redistribuição pelo Vesti**. Avaliar os termos específicos, incluindo disponibilização de GLB ao navegador, SaaS, derivados, texturas e restrições de treinamento. A licença de um programa não determina automaticamente a licença de todos os assets baixados nele.

### 8.3 Registro e atualização

Criar `assets/catalog/licenses/<asset-id>.json` com autor, URL, data, versão da licença, evidência preservada, obrigações, permissão de uso/redistribuição e revisão responsável. Marcas de roupas, logos e rostos de terceiros exigem avaliação própria.

Assets sem procedência ficam em quarentena. Atualizações do catálogo são revisadas e versionadas; nunca baixar plugins/scripts da internet durante um job de usuário.

## 9. Contrato de avatar, anatomia e realismo

### 9.1 Padrão artístico

Semirrealismo significa proporções humanas plausíveis, detalhes selecionados, materiais coerentes e aparência consistente entre bases e roupas. Não depender de uma textura fotográfica sobre uma malha sem anatomia adequada.

Revisar rosto, perfil, pescoço, ombros, mãos, articulações, transição entre cabeça/corpo, pés e silhueta. Evitar definir uma base apenas esticando outra e adicionando cabelo. As opções devem representar pessoas variadas sem inferir atributos sensíveis a partir da foto.

Criar um painel de referência aprovado em `docs/quality/ART_DIRECTION.md`, com vistas frontal/lateral/traseira, expressão neutra, iluminação neutra e exemplos de tecido/cabelo. As imagens atuais de teste não substituem essa definição.

### 9.2 Contrato técnico

- Unidade de trabalho no Blender em metros, com conversão controlada para glTF Y-up; documentar frente e bind pose.
- Esqueleto com nomes semânticos e versão. A contagem de ossos não é uma medida suficiente de qualidade.
- Pose base A ou T definida; transformações coerentes, escala conhecida e origem adequada ao chão.
- Pesos normalizados e limite de influências compatível com os clientes; começar com até quatro por vértice e testar qualquer ampliação.
- Topologia voltada à deformação em rosto, ombro, cotovelo, quadril e joelho; sem buracos/interseções visíveis nas poses aprovadas.
- UVs estáveis nas regiões que precisam manter texturas; identidade dos morphs e correspondências preservadas durante otimização.
- Parâmetros com intervalos e combinações permitidas; corretivos quando duas deformações isoladamente válidas causam artefatos juntas.
- Compatibilidade corpo/roupa incorpora deformação, esqueleto e regiões ocultáveis. Não resolver ajuste corporal apenas com escala global.

### 9.3 Morphs e corpo

Definir parâmetros úteis: largura de ombros, torso/cintura/quadril, distribuição de volume, comprimento relativo de segmentos e dimensões do rosto/nariz/mandíbula. Não oferecer um controle cujo efeito não foi produzido e testado.

A mudança corporal deve coordenar malha, posições relevantes do rig, roupas, acessórios e contato com o chão. Parâmetro visual e medida física não são equivalentes. Medidas fornecidas pela pessoa têm unidade/origem explícita e não recebem precisão inventada.

O exportador glTF do Blender possui suporte a shape keys/morph targets e skinning; preservação efetiva deve ser verificada no GLB e no cliente. [Blender — glTF](https://docs.blender.org/manual/it/4.5/addons/import_export/scene_gltf2.html).

### 9.4 Pele, olhos, cabelo e tecidos

Usar materiais PBR com base color, roughness e normal quando necessários, sem iluminação direcional excessivamente gravada na textura. Separar cor artística, iluminação e material. Cor de base é sRGB e mapas de dados devem seguir o espaço correto do pipeline; evitar conversão duplicada.

Cabelo precisa de volume/silhueta e transições aceitáveis; hair cards ou malhas leves conforme o resultado. Geometria de cabelo de alta complexidade deve ser preparada offline. Olhos, dentes e transparência precisam de inspeção no navegador, não apenas no Blender.

Roupa deve preservar detalhes do tecido ao alterar cor; logotipos/fotos não viram textura 3D coerente automaticamente. Iluminação, câmera, exposição e tone mapping da revisão devem ser consistentes para comparar versões.

## 10. Editor manual

**Local:** `apps/web/src/features/avatar/`, `viewer/`, `packages/domain/appearance/` e contratos.

Fluxo: escolher base → ajustar corpo/rosto → pele/olhos/cabelo → roupas/acessórios → prévia → salvar revisão. Oferecer controles somente para capabilities daquela base.

O editor deve ter limites, valores iniciais, desfazer/refazer, reset por grupo, restauração completa, indicação de rascunho, salvamento explícito ou autosave identificado e navegação sem perda silenciosa. Ajustes devem reagir localmente; exportação/renderização final pode gerar job em segundo plano.

Escolhas como cabelo, barba e corpo são apresentadas como opções visuais; o usuário escolhe como quer se representar. A ausência de uma opção não deve ficar escondida sob um controle sem efeito.

Ao salvar: validar esquema, enviar revisão esperada, persistir receita e asset refs, confirmar gravação e atualizar revisão atual. Se falhar, manter rascunho e informar como tentar novamente.

## 11. Criação por foto

### 11.1 Fluxo previsto

1. Explicar finalidade, destino e retenção da foto antes de enviar; permitir editor sem foto.
2. Orientar captura frontal, rosto visível e luz uniforme. Selfie serve ao rosto; corpo completo ou medidas podem ser pedidos separadamente se necessários.
3. Pré-validar e normalizar arquivo localmente/na ingestão, sem declarar que isso comprova identidade.
4. Registrar autorização/finalidade aplicável, orçamento e job idempotente.
5. Provedor produz parâmetros ou asset; trabalhador adapta/valida compatibilidade e gera prévias.
6. Pessoa revisa o resultado, edita e aceita ou descarta. Resultado não aprovado não substitui sua revisão atual.
7. Remover foto original e derivados conforme política; permitir exclusão dos resultados.

### 11.2 Decisão técnica preferida

Preferir um fluxo que projete a aparência sobre uma base parametrizada compatível com o catálogo. Isso mantém edição de corpo/rosto e roupas. Uma reconstrução de malha arbitrária é alternativa experimental com custo de conversão e validação próprio.

Não prometer que qualquer GLB gerado permite trocar cabelo/roupa ou editar o rosto. Rigging automático não resolve sozinho correspondência de topologia, masks e corrective morphs.

MetaPerson documenta exportação em GLB e parâmetros de LOD/textura, além de autenticação por token. A integração deve manter segredos no servidor e limitar mensagens do iframe à origem e ao conteúdo esperado. Isso é uma possibilidade documentada, ainda não uma prova com os assets do Vesti. [API MetaPerson](https://docs.metaperson.avatarsdk.com/js_api/).

Tripo documenta geração por imagem e tarefas assíncronas de rigging/processamento. O prazo de retenção de seus outputs exige ingestão do resultado no armazenamento do produto. Custos e condições devem ser revalidados na contratação. [API Tripo](https://developers.tripo3d.ai/en/docs/introduction).

### 11.3 Prova antes da escolha

Comparar pelo menos o candidato de avatar parametrizado e uma alternativa de geração de malha, com referências autorizadas, mesmas instruções e critérios. Registrar versões, parâmetros, tentativas, tempo total, custo final, falhas, GLB e resultado depois de editado/vestido.

O piloto deve incluir diferentes tons de pele, cabelos, luz e acessórios, respeitando o público definido e o consentimento. Revisão pelo próprio participante ajuda a avaliar semelhança, mas uma amostra pequena não comprova desempenho populacional. Separar exemplos usados para ajustar o pipeline daqueles usados na avaliação final.

O conector Higgsfield disponível na investigação exigiu reautenticação; nenhum avatar por foto foi gerado e nenhuma foto enviada. Acesso da ferramenta no chat também não equivale a uma credencial de integração do produto.

## 12. Roupas, camadas e caimento

### 12.1 Correspondência com o armário

Cada peça recebe uma representação: aproximada por template, personalizada por textura, ou asset específico validado. O cadastro deve permitir corrigir categoria, forma e cor. Classificação automática é auxiliar e corrigível.

Uma peça preta do armário não deve mudar de categoria ao vestir. Alterar o avatar para outro rig deve resolver uma representação compatível ou explicar a indisponibilidade, mantendo a peça cadastrada.

### 12.2 Pipeline de roupa

Criar template em Blender ou ferramenta de vestuário adequada → ajustar à base/pose → produzir pesos/morphs/masks → produzir UV/material → validar camadas/poses/corpos → exportar LODs → aprovar no catálogo.

Avaliar ferramenta de moldes/simulação somente quando o escopo exigir caimento físico. Uma exportação GLB de uma roupa não comprova simulação interativa nem ajuste a todas as bases.

### 12.3 Camadas e clipping

- Esquema de slots/camadas deve incluir peça íntima/base, topo, parte inferior, agasalho/externa, calçado e acessórios quando suportados.
- Definir incompatibilidades, precedência de camadas e masks corporais por região/versão.
- Usar corrective shapes/ajustes preparados para poses e corpos cobertos pelo catálogo.
- Testar colar com gola/moletom, cabelo com boné/mochila, barra de calça com bota/tênis e braços flexionados com mangas.
- Combinações reprovadas são bloqueadas ou identificadas como experimentais. Não esconder interseção cobrindo-a com o enquadramento.
- Cloth simulation em tempo real é uma fase de pesquisa separada. A primeira entrega pode usar fitting preparado, desde que isso fique claro.

### 12.4 Fidelidade e tamanhos

Salvar nível de aproximação da peça. Para estimar tamanho/caimento físico, exigir medidas confiáveis, dados da peça e do tecido, comparação com roupa real e margem de incerteza. Não recomendar compra ou tamanho como conclusão comprovada com base apenas no avatar artístico.

## 13. Blender no servidor

### 13.1 Papel do Blender

Blender é ferramenta de preparação e processamento 3D: carregar bases confiáveis, aplicar parâmetros, ajustar roupas, preparar rig, gerar LODs/materiais e exportar. O editor interativo continua no navegador.

Modelo de produção: orquestrador recebe job → prepara entradas → executa container → lê relatório → valida GLB/prévias → publica revisão. O Blender não deve manter sessão gráfica compartilhada entre usuários nem executar dentro do processo HTTP da API.

### 13.2 Ambiente e isolamento

- Linux em container com Blender de versão suportada e fixada; registrar imagem/digest, SO, CPU/GPU, plugins e hashes dos templates.
- Começar testando a linha 4.5 LTS já usada nas fontes locais, revalidando suporte e patches no deploy. A escolha definitiva depende dos plugins e da segurança/manutenção.
- Usar Python do Blender e dependências previamente empacotadas. Não instalar módulos durante jobs de usuário.
- Executar como usuário sem privilégios, filesystem raiz somente leitura, diretório temporário por job e limites de CPU/RAM/processos/disco/tempo.
- Container de geometria sem acesso à rede nem a segredos. Orquestrador autorizado faz downloads/uploads antes e depois. GPU/rendering em pool específico quando necessário.
- Aceitar parâmetros/arquivos de formatos definidos; não aceitar scripts, expressões Python, addons ou `.blend` arbitrário de usuário no pipeline de produção.
- Templates `.blend` da biblioteca passam por curadoria e controle de integridade. Autoexec desativado não substitui isolamento contra vulnerabilidades de parsers.

### 13.3 Exemplo de invocação

**Exemplo de contrato operacional; não é um serviço já implantado.**

```bash
blender \
  --background \
  --factory-startup \
  --disable-autoexec \
  --offline-mode \
  --python-exit-code 20 \
  --python /app/pipelines/blender/run_job.py \
  -- --job-file /work/input/job.json
```

Usar subprocesso com vetor de argumentos, sem montar comando shell a partir de parâmetros do usuário. Argumentos depois de `--` são tratados pelo script. As opções do exemplo foram conferidas com `Blender --help` na instalação local 4.5.15 LTS; isso valida a disponibilidade das flags, não o funcionamento de um worker implantado. A documentação descreve execução Python, autoexec e código de saída por exceção; a consulta em inglês falhou nesta sessão, e os trechos indexados da edição 4.5 também sustentam essas opções. [Blender — CLI 4.5](https://docs.blender.org/manual/nb/4.5/advanced/command_line/arguments.html).

### 13.4 Responsabilidades dos scripts

| Arquivo | Contrato |
|---|---|
| `run_job.py` | Ler JSON validado, resolver somente IDs autorizados, executar etapas, produzir relatório e saída não zero em falha |
| `build_avatar.py` | Abrir template confiável, aplicar parâmetros permitidos e criar cena isolada |
| `fit_garments.py` | Aplicar compatibilidade, pesos, corretivos e masks; rejeitar combinações sem suporte |
| `validate_asset.py` | Checar geometria, rig, pesos, morphs, UV, materiais, dimensões e budgets |
| `export_gltf.py` | Exportar contrato glTF/GLB com transforms, extras e texturas necessários |
| `render_previews.py` | Gerar vistas e poses padronizadas com câmera/luz conhecidas |

### 13.5 Entrada, saída e repetibilidade

Job JSON inclui schema, IDs de dono/job/tentativa, base/rig/template, parâmetros, peça/versão, perfil de qualidade e caminhos internos gerados pelo orquestrador. Caminhos recebidos pelo cliente não são usados diretamente.

Saídas mínimas: manifest, GLB(s), thumbnails aprovadas, relatório de validação, versões e tempos por etapa. Não confundir relatório “script terminou” com resultado visual aprovado.

A mesma receita com os mesmos assets deve ser rastreável e visualmente reproduzível. Seeds, quando usadas, devem ser registradas; isso não garante igualdade bit a bit entre arquiteturas/GPU. A política de comparação deve declarar tolerâncias.

### 13.6 CPU, GPU e pré-cálculo

Transformação de malha e exportação podem iniciar em CPU. Renderização e geração neural podem exigir outro perfil de máquina. Medir antes de contratar uma GPU permanente.

Pré-calcular catálogo, thumbnails e compatibilidades frequentes. Se a receita já existe e seu uso é autorizado, reaproveitar resultado por versão. Não compartilhar cache de entradas pessoais entre usuários.

## 14. Fila, falhas e publicação de resultados

### 14.1 Estados

```mermaid
stateDiagram-v2
    [*] --> queued
    queued --> validating
    validating --> processing
    processing --> awaiting_provider
    awaiting_provider --> processing
    processing --> review_required
    processing --> ready
    review_required --> ready
    validating --> failed
    processing --> failed
    awaiting_provider --> submission_unknown
    submission_unknown --> awaiting_provider
    submission_unknown --> failed
    queued --> canceled
    processing --> cancel_requested
    awaiting_provider --> cancel_requested
    cancel_requested --> canceled
```

Definir também expiração, retry programado e recuperação de worker interrompido. Progresso deve refletir etapas reais; se o provedor não fornece percentual, mostrar etapa e tempo decorrido.

### 14.2 Transação e execução

1. API valida usuário, assets, consentimento e orçamento.
2. Na mesma transação, cria o job lógico e um evento de outbox.
3. Dispatcher entrega à fila com ID lógico deduplicável. Falha entre transação e enqueue é recuperável pela outbox.
4. Worker adquire lease e fencing token; cada tentativa grava heartbeat.
5. Trabalho produz arquivos em área exclusiva de tentativa, com limites e cancelamento cooperativo.
6. Validadores aprovam; commit de publicação confirma que o lease e a revisão esperada ainda são atuais.
7. Atualizar manifest/revisão em transação; somente depois o cliente recebe `ready`.
8. Limpar temporários e resultados abandonados por rotina periódica, com período de segurança.

### 14.3 Regras de falha

- Crash antes de publicar não substitui avatar anterior. Crash depois de gravar arquivos mas antes do commit deixa objetos recuperáveis/limpáveis, não uma revisão meio pronta.
- Retry usa backoff e limite. Erro permanente de entrada não deve repetir indefinidamente.
- Timeout de submissão externa pode ter resultado desconhecido. Reconciliar por chave/job do provedor; nunca reenviar geração paga cegamente.
- Cancelamento invalida a publicação pelo worker antigo, mesmo quando o provedor termina depois.
- Download do provedor usa timeout, limite de bytes, destinos permitidos e validação. Não baixar URLs arbitrárias fornecidas por qualquer cliente.
- Reservar custo antes de processar; confirmar gasto conhecido ao concluir. Registrar tentativas e estornos internos conforme o resultado real.
- Reprocessamento administrativo exige escopo, auditoria e controle de custo. Falhas repetidas vão para fila de análise/dead letter.

## 15. Renderização web e desempenho

### 15.1 Organização do viewer

Manter um proprietário claro de renderer, cena, controles, clock, mixers e recursos. Evitar dois renderizadores animados permanentemente para uma prévia pequena e um editor escondido. Usar thumbnail para a visão geral quando adequado, ou compartilhar contexto com viewport controlada.

Suspender animação em aba oculta, página fora de uso e cena sem movimento; renderizar por demanda quando possível. Encerrar ações e liberar geometrias/materiais/texturas/esqueletos/URLs conforme propriedade e referências, sem destruir recursos compartilhados ainda usados.

Troca de modelo deve validar antes de remover o anterior; usar geração/request ID para ignorar resposta atrasada. Clone de rig precisa de esqueleto independente; materiais alterados devem ser isolados entre instâncias.

### 15.2 Entrega e otimização de assets

- GLB como formato de entrega, `.blend` como fonte controlada. Catálogo modular por slots e LODs.
- Avaliar KTX2/Basis e Meshopt conforme suporte real; não combinar compressões sem validar loader, morphs e skinning.
- Pipeline pode usar glTF Transform para otimização; cada transformação deve preservar o contrato e passar por teste visual. [glTF Transform](https://gltf-transform.dev/).
- Executar glTF Validator e regras do Vesti. Um GLB estruturalmente válido ainda pode ter caimento/rosto ruins. [Khronos — Validator](https://github.com/KhronosGroup/glTF-Validator).
- Evitar embutir todas as variantes em um único download quando elas puderem ser carregadas sob demanda.
- Diferenciar bytes de transferência, memória descomprimida, memória de GPU, draw calls e tempo de quadro. Medir no aparelho, não inferir RAM apenas do tamanho do GLB.
- Catálogo imutável pode ter cache longo por hash. Asset privado precisa de autorização e política de cache compatível; thumbnail também é dado privado quando revela a pessoa.

### 15.3 Metas iniciais para calibração

**Metas propostas, ainda não medidas e sujeitas ao aparelho-alvo e à qualidade aprovada.**

| Medida | Meta inicial sugerida | Condição de teste |
|---|---|---|
| Avatar pronto inicial | Até 5 MB de transferência, buscando 3 MB quando viável | Base/roupa visíveis + materiais necessários; registrar exclusões |
| Geometria visível | Ordem de 30–60 mil triângulos por personagem | Catálogo inicial; aumentar só com evidência de ganho e orçamento |
| Interação | Pelo menos 30 FPS no aparelho mínimo escolhido | Cena do provador e combinações de referência; registrar p95 de frame time |
| Ajuste local de aparência | Resposta visível em até 100 ms como meta | Slider/cor sem job remoto |
| Primeira prévia útil | Até 3 s com cache aquecido; até 5 s no cenário frio definido | Rede e aparelho fixados; medir separadamente download/decode/render |
| API comum | p95 até 500 ms como meta inicial | Exclui upload e processamento; carga, região e denominador declarados |
| Estabilidade | Recursos retornam a um patamar estável após trocas | Sessão prolongada, 50 alternâncias e navegação |

Esses números não são promessas de produção. Dados atuais de teste servem como referência, não como orçamento final nem prova de limitação do produto.

## 16. Jornadas, interface e acessibilidade

### 16.1 Estados obrigatórios por jornada

Conta: primeira visita, autenticação, retorno OAuth, falha, expiração, logout e troca de conta.

Avatar: lista, editor, rascunho, salvando, conflito, job pendente, falha, resultado para revisão, importação sem edição suportada e exclusão.

Armário: vazio, carregando, busca sem resultado, cadastro, edição, foto inválida, upload interrompido, quota, offline e arquivamento.

Looks: montar, nomear, salvar, reaplicar, editar revisão, peça arquivada, asset indisponível, compartilhar e revogar.

Integrações: desconectada, autorizando, conectada, permissão revogada, limite excedido, dado antigo e indisponibilidade.

### 16.2 Regras de produto

Texto deve explicar aproximações e processamento real. Não exibir “gerando avatar” quando há apenas prévia de foto, nem “sincronizado” enquanto a gravação ainda está pendente. Exemplos/inspirações fixas não são recomendações personalizadas.

No fallback estático, a interface explica que as personalizações são salvas como configuração, mas a imagem não reflete a edição. Oferecer catálogo/armário/looks e recuperação; desativar apenas ações impossíveis. Tratar `webglcontextlost`/restauração além da falha inicial.

### 16.3 Acessibilidade e responsividade

Adotar WCAG 2.2 AA como alvo verificável: teclado, foco visível/gerenciado, labels, mensagens de erro associadas, contraste, ampliação de texto, alvos de toque adequados e respeito a movimento reduzido. [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

O canvas deve ter alternativa funcional: controles de câmera por botões/teclado, descrição das seleções, estado do avatar e lista de peças. Não exigir arrastar/girar para concluir uma tarefa. Revisar 320/390/768 px, desktop, orientação paisagem e teclado virtual.

## 17. Conta, privacidade e segurança

### 17.1 Identidade e autorização

Usar biblioteca/serviço estabelecido para sessão. O callback atual que decodifica dados do perfil não cria autorização de servidor. Quando Google for verificado diretamente, seguir validação oficial de token e usar identidade estável; não implementar validação própria improvisada. [Google — validação no servidor](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

No modelo proposto, a API usa identidade validada pelo Auth; o cliente não escolhe seu `owner_id`. Usuário só acessa seus dados e compartilhamentos ativos. Usar RLS nas tabelas expostas e políticas equivalentes no Storage; credenciais de administração ficam fora do navegador. [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Storage](https://supabase.com/docs/guides/storage/security/access-control).

A política de conexão da API deve ser explícita: credencial administrativa pode ignorar RLS. Preferir execução sob papel limitado/contexto de usuário para requisições comuns; separar papel do worker/admin e cobrir autorização na camada de serviço e nos testes. Não considerar RLS uma proteção ativa quando a conexão a contorna.

### 17.2 Controles de aplicação

- HTTPS, origens OAuth/CORS restritas e configuração por ambiente.
- Sessão por mecanismo estabelecido; cookies, quando usados, com atributos apropriados e proteção CSRF conforme o fluxo. Não persistir refresh tokens em objetos de negócio.
- Segredos em gestor apropriado; rotação, acesso mínimo, separação dev/staging/prod e prevenção de segredos em Git/logs.
- Dados de usuário renderizados por mecanismos seguros; não interpolar IDs/fotos/textos não validados em HTML.
- Rate limits, quotas e proteção a consumo pago por usuário/conta/IP conforme necessidade; não bloquear só por IP em redes compartilhadas.
- Dependências mantidas, lockfile, análise de vulnerabilidades, revisão de mudanças sensíveis e inventário de componentes/licenças.
- Administração separada, com privilégios mínimos, autenticação forte e auditoria. Acesso de suporte ao dado privado exige finalidade e procedimento.

### 17.3 Fotos, modelos pessoais e legislação

A LGPD distingue dados pessoais e dados biométricos vinculados a pessoa natural, estes incluídos entre dados sensíveis. A classificação do tratamento de fotos/derivados e a base legal dependem da finalidade real; validar com responsável jurídico/privacidade antes da coleta em produção. [LGPD, art. 5º](https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm).

Projetar minimização, acesso, exportação, correção, revogação quando aplicável e exclusão. Explicar provedores/suboperadores, região, transferências e retenção. Não usar fotos para treino, publicidade ou reconhecimento de identidade como extensão silenciosa do provador.

Criar política de retenção aprovada para: selfie original, derivados, avatar aceito, avatar rejeitado, logs, backups, links compartilhados e cópias de provedor. Um TTL técnico não resolve todas as obrigações; exclusão também precisa alcançar thumbnails, jobs pendentes, caches e terceiros conforme contrato.

Até definição do tratamento de menores, recomendar piloto somente com adultos voluntários. Abrir o produto a menores requer revisão específica e mecanismos apropriados, não uma suposição implícita.

### 17.4 Exclusão e recuperação

Pedido de exclusão deve ser idempotente, bloquear novos jobs, revogar compartilhamentos e impedir republicação por worker atrasado. Excluir/expirar arquivos e credenciais; registrar conclusão mínima sem preservar o conteúdo removido. Backups devem ter prazo e procedimento para não reintroduzir dados excluídos numa restauração.

Separar backup de banco e backup dos objetos. A documentação do Supabase esclarece que backup de banco não inclui os arquivos do Storage; planejar cópia/restauração de ambos. [Backups](https://supabase.com/docs/guides/platform/backups).

## 18. Clima, agenda, recomendações e social

### 18.1 Clima

Consultar com timeout, cache por região/tempo e fallback explícito. Localização precisa é opcional; permitir cidade manual. Interpretar códigos meteorológicos pela tabela oficial e manter data/localidade independentemente da disponibilidade do clima.

Indicar fonte/atribuição. Rever licença e plano para uso comercial: os termos da API gratuita Open-Meteo consultados a limitam a uso não comercial. [Termos](https://open-meteo.com/en/terms).

### 18.2 Agenda

Conectar por consentimento específico, separado do login de perfil. Começar com leitura estritamente necessária; escopo final depende das funções realmente oferecidas e da verificação exigida pelo Google. [Escopos Calendar](https://developers.google.com/workspace/calendar/api/auth).

Armazenar tokens de modo protegido no servidor; revogar ao desconectar. Tratar fuso, dia inteiro, recorrência, alterações, exclusões, paginação, expiração de sincronização e indisponibilidade. Guardar apenas detalhes necessários e não compartilhar título/local de eventos automaticamente com amigos.

### 18.3 Recomendações

Iniciar com regras explícitas e corrigíveis: categoria, ocasião informada, temperatura/chuva, preferências e peças disponíveis. Oferecer explicação da sugestão e feedback. Não chamar sugestões estáticas de IA personalizada.

Recomendações baseadas em modelo podem entrar depois de avaliação. Registrar dados usados, versão, latência, custo e rejeições; conteúdo privado não deve ir a um provedor adicional sem finalidade e transparência adequadas. Medir utilidade por uso/salvamento e avaliação da pessoa, sem fabricar demanda ou eficácia.

### 18.4 Social

Amizade por aceite, looks privados por padrão, seleção de destinatários, revogação, expiração e bloqueio. Comentários/reação dependem do acesso ao look e das regras de moderação.

Criar denúncia, limites antiabuso, administração e notificações com preferência da pessoa. Link compartilhado não expõe fotos de referência nem o armário inteiro. Revogar acesso deve impedir novas consultas e invalidar permissões de mídia quando necessário.

## 19. Testes e validação de qualidade

### 19.1 Camadas de teste

| Camada | Casos principais | Local |
|---|---|---|
| Unidade | Normalização, limites, receitas de look, compatibilidade, migração e custo | `tests/unit/` e domínio |
| Integração | Transações SQL, FKs, RLS, Storage, outbox, jobs e concorrência | `tests/integration/` |
| Contrato | API/web/provider adapter, versões e eventos desconhecidos | `packages/contracts/`, integração |
| E2E | Jornadas em navegador, reload, offline, falhas e dois usuários | `tests/e2e/` |
| Asset | Validator, rig, pesos, morphs, materiais, origem e budgets | `tests/assets/` |
| Visual | Vistas/poses/corpos/roupas, comparação com referência aprovada | `assets/catalog/quality/` |
| Segurança | Autorização negativa, uploads, consumo pago, revogação e isolamento | `tests/security/` |
| Desempenho | Cold/warm, frame time, recursos, jobs, fila e custos | `tests/performance/` |
| Operação | Deploy, rollback, restauração e expurgo | runbooks e ensaios de staging |

Mocks podem testar comportamento de falha, mas integração real é comprovada separadamente em ambiente autorizado. Não declarar provedor de foto/Google/banco remoto funcionando com base apenas em stubs.

### 19.2 Cenários que precisam estar no aceite

- Cadastro com e sem foto, edição, busca vazia, arquivamento e look relacionado.
- Quota/rede/banco falham antes e depois do commit; nenhum sucesso falso nem duplicação.
- Migração da 0.4 e 0.5, dados corrompidos e importação repetida para a mesma conta.
- Criar look completo, recarregar, mudar dispositivo e reaplicar a mesma revisão.
- Usuário A não acessa IDs, assets, jobs, links revogados ou relações de B.
- Importação GLB válida/inválida, orçamento excedido e resposta de carregamento atrasada.
- Dois presets, todos os slots suportados, poses e extremos de morphs; revisar também pares conflitantes e combinações completas de referência.
- WebGL ausente, contexto perdido, apenas um renderer disponível, falha de CDN e retorno da aplicação.
- Worker morre, lease expira, job é entregue novamente, provedor responde depois do cancelamento, submissão fica desconhecida.
- Logout/troca de conta, remoção de cookies/storage, exportação e exclusão sem reintrodução por jobs/backups.
- Teclado, leitor de tela nos fluxos principais, zoom, toque, rotação e aparelho físico.

### 19.3 Avaliação visual e por foto

Produzir vistas frontal/lateral/traseira e poses de cotovelo/ombro/quadril/joelho para cada conjunto de referência. Observar anatomia, rosto/perfil, cabelo, costuras, máscaras, clipping, pele, proporções e materiais.

Antes de medir fidelidade, definir rubrica e limiares aprovados: semelhança reconhecida pelo participante, aparência semirrealista consistente, editabilidade, roupa aplicável, ausência de defeitos impeditivos e desempenho. Uma pontuação agregada não pode ocultar falha grave de rosto/rig.

Usar calibração para ajustar e uma avaliação separada para decidir. Preservar resultados ruins e tempo/custo de tentativas; não apresentar apenas as melhores saídas nem chamar piloto pequeno de validação universal.

### 19.4 Evidências e estados

Cada requisito fica em `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `IMPLEMENTED_NOT_VERIFIED` ou `VERIFIED`, com commit, ambiente e evidência. Um relatório de teste indica `PASS`, `FAIL`, `NOT_RUN` ou `INCONCLUSIVE` para o que avaliou. Um teste que reproduz defeito pode passar enquanto o produto permanece com defeito.

## 20. Entrega, ambientes e operação

### 20.1 Ambientes

Desenvolvimento reproduzível, CI, staging e produção separados; bancos, buckets, OAuth e credenciais distintos. Fixtures são sintéticas/consentidas, identificadas como teste e nunca uma cópia informal de fotos reais de produção.

Infra deve declarar região, armazenamento persistente/temporário, execução de containers longos, limites, fila, autoscaling e rede. Funções HTTP curtas não são o lugar para Blender. Kubernetes e múltiplas regiões só entram quando necessidade/equipe justificarem; não são condição automática de robustez.

### 20.2 Pipeline de entrega

1. Instalação por lockfile e checagem de ambiente/configuração.
2. Tipos/lint e testes relevantes.
3. Migração em banco de teste; validação de políticas e compatibilidade.
4. Build de web/API/worker e imagem Blender versionada; inventário de dependências.
5. Validação de assets modificados e referência visual quando aplicável.
6. Deploy de staging, smoke/E2E e limites de custo para integrações reais.
7. Migrações compatíveis por expandir → migrar → retirar, sem quebrar versão anterior durante rollout.
8. Deploy controlado de produção conforme autorização; verificação e rollback preparado.

Preservar dados na reversão: rollback de binário não desfaz automaticamente migração de banco ou mudanças de asset. Evitar migração destrutiva sem backup e plano de recuperação testado.

### 20.3 Observabilidade e suporte

Logs estruturados por `request_id`, `job_id`, `attempt_id` e versão; métricas de erros/latência, profundidade/idade da fila, crashes, orçamento, bytes e duração. Não registrar foto, token, URL privada assinada ou atributos desnecessários.

Alertas para indisponibilidade, falha de autorização, fila presa, aumento de custo, falta de disco/memória e falha de exclusão. Interface administrativa mostra estado seguro, permite investigar e reprocessar com controle, sem expor fotos por padrão.

### 20.4 Recuperação

Metas iniciais propostas para piloto com dados reais: RPO de até 15 min e RTO de até 4 h para dados essenciais, condicionados ao plano contratado e a ensaio real. O orçamento deve cobrir recuperação de banco/PITR e proteção de objetos correspondente. Qualquer objetivo menos exigente precisa ser uma decisão explícita do produto; backup diário isolado não atende a essa meta.

Criar runbooks para: provedor fora, job preso, excedente de custos, credencial exposta, arquivo inválido, incidente de acesso, banco/objeto perdido, restauração e exclusão. Exercitar pelo menos um restore completo antes de coletar dados relevantes em produção.

## 21. Custos e capacidade

### 21.1 Custos a acompanhar

Infra fixa + operações de banco + armazenamento/backups + tráfego/egress + identidade + minutos de CPU/GPU + gerações externas + tentativas + suporte/moderação. Não tratar preço de uma geração isolada como custo de avatar pronto.

```text
custo mensal estimado = base fixa
  + usuários ativos × consumo médio de dados/arquivos
  + jobs locais × custo médio observado por job
  + gerações externas × custo médio real incluindo tentativas
  + entrega de mídia + backup + operação
```

O custo observado por avatar aceito deve incluir resultados descartados. Registrar unidade, período e denominador; separar projeção, orçamento e gasto confirmado.

### 21.2 Controles

Quotas por conta/tipo de job; limite de concorrência; reserva de orçamento; detecção de repetição; fila por prioridade justa; timeout; limitação de tentativas; cache autorizado; redução de LOD e capacidade de pausar geração paga sem parar o armário/editor.

Antes de escolher hosting, medir um job representativo em CPU e, se necessário, GPU: RAM máxima, VRAM, tempo por etapa, disco e tamanho de saída. Dimensionamento final depende de carga e orçamento definidos; nenhum servidor/plano foi contratado por este documento.

## 22. Plano de execução e matriz de cobertura

### 22.1 Etapas e dependências

| Etapa | Entrega | Depende de | Condição de saída |
|---|---|---|---|
| F0 | Consolidar main, diagnóstico e contrato de produto | Estado Git e diretrizes | Referência preservada; decisões pendentes identificadas |
| F1 | Correções de integridade e migração local | F0 | Falhas reproduzidas corrigidas; backup e dados da 0.5 preservados |
| F2 | Domínio, API, conta, banco e assets | Contratos + ambiente | Isolamento entre usuários, transações e arquivos verificados |
| F3 | Pré-modelos, rig e editor semirrealista | Contrato 3D e licenças | Base/roupas de referência aprovadas e edição persistente |
| F4 | Armário ligado ao 3D e looks reproduzíveis | F1/F2/F3 | Jornada completa salva/reaplicada em outro dispositivo |
| F5 | Blender assíncrono e prova por foto | Jobs, assets e política de fotos | Cancelamento/recuperação; resultado compatível e aceito pelo participante |
| F6 | Clima/agenda/recomendações | Núcleo e permissões | Integrações reais com erro/revogação tratados |
| F7 | Social e compartilhamento | Conta/looks/privacidade | Acesso privado, revogação, bloqueio e moderação |
| F8 | Piloto operacional e produção | Critérios das fases liberadas | QA visual, aparelho, carga, custo, backup e suporte aprovados |

Fases não autorizam automaticamente contratação/publicação. É possível desenvolver contratos e pesquisar assets em paralelo conceitualmente; resultados que dependem de outro módulo não recebem aceite antes da integração.

### 22.2 Matriz de cobertura

Todos os itens abaixo começam como **planejados**, salvo o estado atual descrito no diagnóstico. Donos sugeridos são funções, não pessoas já alocadas.

| ID | Entrega / prioridade | Onde implementar | Dono sugerido | Evidência de aceite |
|---|---|---|---|---|
| REQ-01 | Diagnóstico e continuidade / P0 | `docs/`, estado do projeto | Liderança técnica | Commit-base, pendências e decisões recuperáveis |
| REQ-02 | Corrigir dados inválidos / P0 | storage e domínio web | Web | FIX-01 com casos corrompidos |
| REQ-03 | Escrita sem falso sucesso / P0 | repositórios e serviços | Web/API | FIX-02 com quota e falha de rede |
| REQ-04 | Migração 0.4/0.5 / P0 | `scripts/migrate-legacy/` | Dados | Contagens, mídia, customizações e reexecução |
| REQ-05 | Esquema e integridade / P0 | migrações e `packages/db/` | Dados/API | FKs, transações e isolamento por dono |
| REQ-06 | Conta e sessão / P0 | auth web/API | API | Login/logout/expiração e acesso negativo |
| REQ-07 | Arquivos e upload / P0 | assets/API/worker | API/Infra | Quarentena, budgets e autorização |
| REQ-08 | Catálogo e licenças / P0 | `assets/catalog/` | 3D/Produto | Manifest, origem e licença por asset |
| REQ-09 | Contratos de rig/base / P1 | manifests e pipeline | 3D | Versões, poses e correspondência de roupa |
| REQ-10 | Base semirrealista / P1 | fontes controladas e pipeline | Artista 3D | Revisão anatômica e visual de referência |
| REQ-11 | Morphs de rosto/corpo / P1 | base/rig/editor | 3D/Web | Extremos e corretivos sem falha impeditiva |
| REQ-12 | Editor completo / P1 | feature avatar | Web | Edição, desfazer, reset, rascunho e revisão |
| REQ-13 | Cabelo/pele/olhos / P1 | catálogo e materiais | 3D/Web | Aparência consistente nas bases aprovadas |
| REQ-14 | Roupas e camadas / P1 | catálogo/compatibilidade | 3D | Pares conflitantes e poses verificados |
| REQ-15 | Peça → representação / P1 | armário/domínio | API/Web | Categoria, forma e aproximação corretas |
| REQ-16 | Look reproduzível / P1 | looks e revisões | API/Web | Salvar/reload/reaplicar com versões |
| REQ-17 | Importação GLB / P1 | assets/viewer | 3D/Web | Preservação anterior, capabilities e reload |
| REQ-18 | Offline/sincronização / P1 | storage/sync | Web/API | Reenvio idempotente e conflito recuperável |
| REQ-19 | Jobs e outbox / P0 | API/workers/DB | API | Crash/retry/cancelamento sem duplicar resultado |
| REQ-20 | Blender isolado / P0 | pipeline e containers | 3D/Infra | Sem rede/segredos, budgets, versão e falha limpa |
| REQ-21 | Foto→avatar / P1 | providers/pipeline/editor | 3D/API | Geração real autorizada, editável e compatível |
| REQ-22 | Privacidade e retenção / P0 | privacy/políticas/storage | Produto/Privacidade | Consentimento/finalidade, expurgo e revogação |
| REQ-23 | WebGL/fallback / P1 | viewer/bootstrap | Web | Ausência/perda de contexto sem perder núcleo |
| REQ-24 | Mobile/acessibilidade / P1 | layout/componentes/viewer | Web/QA | Aparelhos, teclado, leitor e zoom |
| REQ-25 | Desempenho e LOD / P1 | viewer/pipeline/CDN | 3D/Web | Medições cold/warm e sessão prolongada |
| REQ-26 | Segurança de acesso / P0 | API/RLS/Storage | Segurança/API | Usuários A/B, links e jobs privados |
| REQ-27 | Validação de qualidade / P1 | testes e catálogo | QA/3D | Asset Validator e revisão visual aprovada |
| REQ-28 | CI/CD e migrações / P0 | workflows/infra | Infra | Teste bloqueante, staging e rollback |
| REQ-29 | Backups e restore / P0 | infra/runbooks | Infra | Banco e arquivos restaurados juntos |
| REQ-30 | Observabilidade / P1 | telemetry/monitoring | Infra/API | Correlação e alertas sem vazamento de dados |
| REQ-31 | Custo e quotas / P0 | jobs/usage/admin | API/Produto | Limite, reserva, gasto e cancelamento |
| REQ-32 | Clima real / P2 | integração clima | API/Web | Fonte, timeout, fallback e plano aplicável |
| REQ-33 | Calendar / P2 | integrações agenda | API/Web | Autorização mínima, sync e desconexão |
| REQ-34 | Sugestões úteis / P2 | recommendations | Produto/API | Explicação, feedback e avaliação de uso |
| REQ-35 | Social privado / P2 | social/sharing | API/Web | Aceite, acesso, revogação e bloqueio |
| REQ-36 | Moderação/notificações / P2 | social/admin | Produto/API | Denúncia, limites e preferências |
| REQ-37 | Exportação/exclusão / P0 | privacy/jobs | API/Infra | Dados exportáveis; expurgo sem republicação |
| REQ-38 | Administração/suporte / P1 | admin/runbooks | API/Operação | Escopo mínimo e trilha de auditoria |
| REQ-39 | Dependências e manutenção / P1 | CI/config/ADR | Liderança técnica | Versões fixadas, licenças e atualização testada |
| REQ-40 | Piloto e liberação / P0 | `docs/quality/` | Produto/QA | Critérios por módulo e pendências conhecidas |

### 22.3 Checklist de liberação por escopo

- [ ] Requisitos e limites da versão definidos; itens fora da versão continuam rastreados.
- [ ] Sem perda/falso sucesso nos dados; migrações e rollback exercitados.
- [ ] Conta, arquivos, looks e jobs isolados entre usuários.
- [ ] Bases/roupas aprovadas; qualidade visual examinada no destino.
- [ ] Foto processada somente no fluxo/provedor autorizado e com resultado validado.
- [ ] Look salvo pode ser reproduzido com suas referências e versões.
- [ ] Falhas, cancelamento, offline e fallback são compreensíveis e recuperáveis.
- [ ] Desempenho/custos medidos no ambiente-alvo; limites ativos.
- [ ] Backup de banco e mídia restaurável; exclusão não é revertida silenciosamente.
- [ ] Operação, suporte, observabilidade, privacidade e licenças possuem responsáveis.
- [ ] Nenhuma alegação de fidelidade/caimento excede as evidências disponíveis.

## 23. Decisões pendentes e revisão contínua

Antes de fechar contratação/escopo de produção, definir e registrar em ADR:

| Decisão | Por que altera a solução | Recomendação inicial |
|---|---|---|
| Público e aparelhos mínimos | Determina inclusão, budgets e validação | Piloto adulto e conjunto de celulares/navegadores explicitamente escolhido |
| Fidelidade física desejada | Muda captura, modelo corporal e fitting | Começar com representação visual honesta; caimento físico é trilha própria |
| Provedor por foto | Muda licença, custo, dados e compatibilidade | Prova comparativa antes de dependência de produção |
| Base/rig canônicos | Define todo o catálogo de roupas | Avaliar base própria/MPFB e compatibilidade com fluxo por foto |
| Orçamento e escala | Determinam hosting, GPU e disponibilidade | Definir teto mensal e custo por avatar aceito antes do piloto pago |
| Retenção e regiões | Determinam contratos e dados armazenados | Minimizar foto original e documentar política aprovada |
| Equipe e manutenção | Determinam complexidade operacional viável | Backend modular e serviços gerenciados onde ajudarem |
| Modelo comercial | Altera planos de API, quotas e custos | Não assumir que serviços gratuitos permitem uso comercial |
| Conteúdo social/menores | Exige proteção e operação específicas | Liberar somente após requisitos próprios |

A revisão de cobertura deve ocorrer quando novos requisitos, dados ou falhas surgirem. Para cada problema novo, atualizar um requisito/critério existente ou criar um item identificado, com responsável e evidência. Não substituir esse trabalho por regras vagas como “usar o melhor” ou “não deixar passar nada”.

Este documento cobre os domínios identificados até esta versão. Completude de produto é demonstrada por rastreabilidade, execução e revisão; não existe garantia verificável de ausência absoluta de lacunas futuras.

## 24. Fontes e evidências

### 24.1 Evidências locais

- Repositório: `guigox22/vesti-web`, main `3becd87` após atualização nesta sessão.
- Teste `python3 tests/check_vesti.py`: PASS na main atual, para estrutura dos dois modelos, variantes, IDs e sintaxe.
- Investigação detalhada: [INVESTIGACAO-0.5.md](analise-vesti/INVESTIGACAO-0.5.md).
- Falhas isoladas anteriores: [falhas-0.5.json](analise-vesti/evidencias/falhas-0.5.json), base `4582808`; DOM/quota simulados explicitamente.
- Assets anteriores: [assets-0.5.json](analise-vesti/evidencias/assets-0.5.json), contagens e cálculo de imagens, sem benchmark de GPU.
- Fonte Blender examinada: [blender-feminino-0.5.txt](analise-vesti/evidencias/blender-feminino-0.5.txt).
- Implementação WIP preservada em `13aa9dc`, não integrada nem declarada verificada.

### 24.2 Método e limites das fontes

Foram consultadas fontes primárias de ferramentas, formatos, serviços, acessibilidade e legislação para sustentar as escolhas. As afirmações documentadas estão ligadas às fontes perto do trecho correspondente. Recomendações de arquitetura, nomes de tabelas, caminhos, budgets e fases são projeto proposto para o Vesti, não exigências desses fornecedores.

As páginas completas do manual Blender/Three.js tiveram falhas de abertura pela ferramenta web; as opções Blender e suporte glTF foram consultados em resultados indexados oficiais da edição 4.5. As flags do exemplo foram também confirmadas no `--help` do Blender local 4.5.15 LTS. Validar o pipeline completo e sua imagem fixada antes da implantação. Nenhum plano pago, serviço cloud, modelo final, integração por foto ou infraestrutura descrita foi provisionado por este documento.
