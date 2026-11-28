# Planejamento — Whiteboard Privado de Investigação e Organização de Evidências

## 1. Visão geral

O projeto será um **website privado no formato de whiteboard de investigação**, voltado principalmente para **organização de evidências**.

O sistema deve permitir que poucos usuários autorizados organizem, relacionem, filtrem e visualizem diferentes tipos de materiais em um quadro visual semelhante a um mural de investigação.

### Requisitos já definidos

- Não haverá criação pública de contas.
- Não haverá formulário de cadastro.
- O acesso inicial terá **um único login compartilhado**:
  - Usuário: `Lucas`
  - Senha inicial: `<SENHA-INICIAL-REMOVIDA>`
- O sistema deverá aceitar diversos tipos de evidências:
  - texto;
  - imagens;
  - vídeos;
  - áudios;
  - PDFs;
  - documentos;
  - links;
  - capturas de tela;
  - notas;
  - arquivos genéricos.
- Poucos usuários autorizados utilizarão a aplicação.
- O objetivo principal é organizar evidências visualmente e criar relações entre elas.

> **Importante:** a senha não deve ser escrita diretamente no código do frontend nem armazenada em texto puro no repositório. O valor definido acima será a credencial inicial, mas a aplicação deverá validar uma versão derivada/hasheada da senha no backend.

---

# 2. Conceito do produto

A aplicação pode ser dividida em três níveis:

1. **Casos**
2. **Whiteboards**
3. **Evidências**

Exemplo:

```text
Caso: Investigação A
│
├── Quadro principal
│   ├── Pessoa A
│   ├── Foto 01
│   ├── Vídeo 01
│   ├── Documento PDF
│   └── Endereço
│
├── Linha do tempo
│
└── Arquivos do caso
```

Cada evidência pode ser colocada no whiteboard como um **card/nó visual** e ligada a outras por conexões.

Exemplo:

```text
[Pessoa]
    │
    ├── conhece ─────> [Pessoa]
    │
    ├── aparece em ──> [Foto]
    │
    └── associado a ─> [Local]
```

---

# 3. Experiência principal do usuário

## Tela 1 — Login

Interface simples contendo:

- campo de usuário;
- campo de senha;
- botão `Entrar`;
- mensagem de erro genérica em caso de credenciais inválidas.

Não deve existir:

- "Criar conta";
- "Cadastrar";
- login social;
- recuperação pública de senha;
- redefinição de senha pelo usuário.

### Autenticação

Fluxo recomendado:

```text
Navegador
   │
   │ POST /api/auth/login
   ▼
Cloudflare Worker
   │
   ├── verifica usuário
   ├── verifica hash da senha
   └── cria sessão
          │
          ▼
Cookie HttpOnly + Secure
```

Nunca colocar algo como:

```javascript
if (username === "Lucas" && password === "<SENHA-INICIAL-REMOVIDA>")
```

no código enviado ao navegador.

---

# 4. Tela inicial — Casos

Após o login, a primeira tela deverá mostrar os casos existentes.

Cada caso poderá possuir:

- título;
- descrição;
- status;
- data de criação;
- data da última alteração;
- quantidade de evidências;
- quantidade de conexões;
- imagem/capa opcional.

### Ações

- criar caso;
- abrir caso;
- duplicar caso;
- arquivar caso;
- excluir caso;
- pesquisar casos.

Para o MVP, exclusões devem preferencialmente usar **lixeira/soft delete** em vez de apagar os dados imediatamente.

---

# 5. Whiteboard

Esta será a parte principal do sistema.

## Layout recomendado

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Caso X            Busca                       Salvar     Usuário     │
├──────────────┬──────────────────────────────────────┬───────────────┤
│              │                                      │               │
│ Evidências   │                                      │ Propriedades  │
│              │             WHITEBOARD               │               │
│ Imagens      │                                      │ Título        │
│ Vídeos       │                                      │ Tags          │
│ Textos       │                                      │ Fonte         │
│ PDFs         │                                      │ Datas         │
│ Links        │                                      │ Observações   │
│              │                                      │               │
├──────────────┴──────────────────────────────────────┴───────────────┤
│ Zoom  - 100% +     Ajustar quadro     Mini mapa                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

# 6. Tipos de cards no quadro

Cada tipo de informação deverá ter um card específico.

## Texto

Exibir:

- título;
- trecho;
- tags;
- observações.

## Imagem

Exibir:

- thumbnail;
- nome;
- descrição;
- data;
- tags.

Ao clicar, abrir visualização ampliada.

## Vídeo

Exibir:

- thumbnail;
- nome;
- duração, quando disponível;
- descrição;
- botão de reprodução.

O vídeo completo não precisa ficar carregado enquanto o quadro estiver aberto.

## Áudio

Exibir:

- título;
- player;
- duração;
- notas.

## PDF/documento

Exibir:

- ícone;
- nome;
- número de páginas, quando disponível;
- descrição;
- botão de visualização/download.

## Link

Exibir:

- domínio;
- título;
- URL;
- descrição;
- captura/thumbnail opcional.

## Pessoa

Card especializado com:

- nome;
- foto;
- aliases;
- descrição;
- tags;
- contatos, se relevantes ao caso;
- campos personalizados.

## Local

Card especializado com:

- nome;
- endereço/texto;
- coordenadas opcionais;
- imagem;
- observações.

## Nota

Card simples semelhante a um post-it.

---

# 7. Conexões entre evidências

O usuário deverá conseguir arrastar uma ligação entre dois cards.

Exemplo:

```text
[Foto]
   │
   └── "registrada em" ──> [Local]
```

Cada conexão poderá possuir:

- origem;
- destino;
- título;
- descrição opcional;
- direção;
- tipo;
- estilo visual opcional.

Exemplos de relações:

- conhece;
- pertence a;
- aparece em;
- citado em;
- ocorreu em;
- trabalha com;
- possui;
- relacionado a;
- enviado por;
- recebeu de;
- antes de;
- depois de.

Também deve existir uma relação genérica:

`Relacionado a`

---

# 8. Recursos essenciais do whiteboard

## Prioridade P0 — MVP

Implementar primeiro:

- login privado;
- criação de casos;
- criação de quadros;
- criação de cards;
- upload de imagens;
- upload de vídeos;
- upload de documentos;
- notas;
- arrastar cards;
- zoom;
- pan;
- conectar cards;
- editar conexões;
- salvar posição dos cards;
- excluir/restaurar itens;
- tags;
- busca;
- filtros;
- visualizador de evidências;
- salvamento automático.

## Prioridade P1

Depois do MVP:

- histórico de alterações;
- timeline;
- agrupamento de cards;
- seleção múltipla;
- duplicação;
- atalhos de teclado;
- mini mapa;
- filtros avançados;
- favoritos;
- categorias de evidências;
- comentários;
- exportação;
- backups;
- hash de arquivos;
- detecção de arquivos duplicados.

## Prioridade P2

Recursos futuros:

- OCR de imagens;
- extração de texto de PDFs;
- transcrição de áudio/vídeo;
- pesquisa global pelo conteúdo;
- geração automática de thumbnails;
- análise de metadados;
- visão em grafo;
- visão em linha do tempo;
- mapas;
- comparação de evidências;
- relatórios automáticos;
- colaboração em tempo real.

---

# 9. Funcionalidade muito recomendada: painel de propriedades

Ao selecionar qualquer item do whiteboard, abrir um painel lateral.

Exemplo:

```text
Título
Descrição
Tipo
Tags

Fonte
Data de obtenção
Data relacionada ao evento

Arquivo original
Tamanho
Tipo MIME
Hash

Observações

Criado em
Modificado em
```

Isso evita tentar colocar todas as informações dentro do card.

---

# 10. Biblioteca recomendada para o whiteboard

## React Flow / `@xyflow/react`

É uma boa escolha para este projeto porque trabalha naturalmente com:

- nodes;
- edges;
- drag-and-drop;
- zoom;
- pan;
- seleção;
- custom nodes;
- custom edges;
- controles;
- mini mapa.

Os cards de evidências serão **Custom Nodes**.

As relações serão **Edges**.

Exemplo lógico:

```typescript
type EvidenceNode = {
  id: string
  type: "image" | "video" | "text" | "pdf" | "person" | "place"
  position: {
    x: number
    y: number
  }
  data: {
    evidenceId: string
    title: string
  }
}
```

---

# 11. Stack recomendada

## Frontend

```text
React
TypeScript
Vite
Tailwind CSS
React Flow
Zustand
```

### Motivos

**React + TypeScript**
- ecossistema grande;
- manutenção simples;
- bom suporte a componentes complexos.

**React Flow**
- núcleo do whiteboard.

**Zustand**
- estado local do quadro;
- seleção;
- ferramentas;
- alterações ainda não sincronizadas.

**Tailwind**
- acelera a criação da interface.

---

# 12. Backend

## Recomendação principal

**Cloudflare Workers**

O Worker será responsável por:

- login;
- logout;
- validação de sessão;
- autorização;
- API dos casos;
- API dos quadros;
- API das evidências;
- geração de URLs temporárias para arquivos;
- acesso ao D1;
- acesso ao R2.

---

# 13. Banco de dados

## Cloudflare D1

Usar o D1 para armazenar **metadados**, e não os arquivos pesados.

Exemplo:

```text
D1
├── casos
├── boards
├── evidencias
├── nodes
├── edges
├── tags
├── eventos/auditoria
└── sessoes
```

### Limite gratuito atual relevante

No Workers Free, o D1 oferece atualmente:

- até 5 GB de armazenamento total;
- 5 milhões de linhas lidas por dia;
- 100 mil linhas escritas por dia.

Para poucos usuários, isso tende a ser muito maior do que a necessidade inicial do projeto.

---

# 14. Armazenamento de arquivos

## Cloudflare R2

Usar para:

- imagens;
- vídeos;
- áudios;
- PDFs;
- documentos;
- thumbnails;
- anexos;
- exports;
- backups de arquivos.

Não salvar esses arquivos diretamente no banco D1.

Estrutura sugerida:

```text
evidence/
  case_<id>/
    <evidence-id>/
      original/
        arquivo.ext

      preview/
        thumbnail.webp

      derived/
        preview.pdf
```

---

# 15. Por que o Cloudflare R2 é especialmente interessante

No nível gratuito atual, o R2 inclui aproximadamente:

- 10 GB-month de armazenamento por mês;
- 1 milhão de operações Class A/mês;
- 10 milhões de operações Class B/mês;
- egress direto gratuito.

Isso é especialmente útil porque vídeos e imagens podem consumir muita banda.

### Atenção

10 GB não é muito quando vídeos originais são armazenados.

Exemplo:

```text
20 vídeos × 500 MB ≈ 10 GB
```

Por isso, é importante mostrar no sistema:

- espaço usado;
- tamanho de cada evidência;
- arquivos maiores;
- alerta de armazenamento.

---

# 16. Upload de vídeos e arquivos grandes

Os arquivos não devem passar pelo backend inteiro.

Fluxo recomendado:

```text
1. Usuário escolhe arquivo
        │
        ▼
2. Frontend pede autorização ao Worker
        │
        ▼
3. Worker confirma sessão
        │
        ▼
4. Worker gera autorização temporária de upload
        │
        ▼
5. Navegador envia arquivo diretamente ao R2
        │
        ▼
6. Frontend confirma upload
        │
        ▼
7. Worker registra evidência no D1
```

Isso evita transformar o Worker em um proxy para arquivos grandes.

O R2 suporta URLs pré-assinadas para uploads diretos.

Para arquivos maiores, uma segunda etapa poderá implementar **multipart upload**, que permite:

- continuar uploads interrompidos;
- enviar partes em paralelo;
- trabalhar melhor com vídeos grandes.

O R2 atualmente suporta objetos multipart de até aproximadamente 5 TiB, embora o projeto deva definir limites muito menores por motivos de custo, segurança e experiência do usuário.

---

# 17. Bucket privado

O bucket de evidências **não deverá ser público**.

Nunca expor um link permanente público como:

```text
https://bucket-publico/exemplo/video.mp4
```

Fluxo ideal:

```text
Usuário autenticado
      │
      ▼
Worker valida sessão
      │
      ▼
URL temporária
      │
      ▼
Arquivo do R2
```

URLs temporárias devem expirar rapidamente.

---

# 18. Arquivos e thumbnails

Carregar dezenas de vídeos completos dentro do whiteboard deixaria a aplicação pesada.

Por isso:

```text
Whiteboard
   │
   ├── usa thumbnail
   │
   └── abre arquivo original somente quando necessário
```

Para vídeos:

```text
Card
┌─────────────────────┐
│      thumbnail      │
│         ▶           │
├─────────────────────┤
│ Video 001.mp4       │
│ 253 MB              │
└─────────────────────┘
```

---

# 19. Integridade de evidências

Uma funcionalidade especialmente útil para este tipo de sistema é calcular um hash do arquivo.

Sugestão:

```text
SHA-256
```

Ao importar:

```text
arquivo.mp4
      │
      ▼
calcular SHA-256
      │
      ▼
armazenar hash
```

Exemplo:

```text
SHA-256:
af3c...91b7
```

Isso permite posteriormente verificar se o arquivo original mudou.

Também facilita detectar duplicatas.

---

# 20. Metadados de evidência

Cada evidência deverá permitir armazenar:

```text
ID
Tipo
Título
Descrição
Fonte
Tags

Data relacionada ao conteúdo
Data de coleta/importação

Nome original do arquivo
Nome armazenado
MIME type
Tamanho

Hash SHA-256

Observações
Criado em
Atualizado em
```

Nunca substituir silenciosamente o arquivo original.

Se uma versão editada for criada:

```text
Original
   │
   ├── thumbnail
   ├── versão comprimida
   └── versão editada
```

O original continua preservado.

---

# 21. Modelo de banco de dados sugerido

## `cases`

```text
id
title
description
status
created_at
updated_at
archived_at
```

## `boards`

```text
id
case_id
title
description
created_at
updated_at
```

## `evidence`

```text
id
case_id

type
title
description
source

occurred_at
collected_at

file_key
original_filename
mime_type
size_bytes
sha256

created_at
updated_at
deleted_at
```

## `nodes`

```text
id
board_id
evidence_id

x
y
width
height
z_index

created_at
updated_at
```

## `edges`

```text
id
board_id

source_node_id
target_node_id

label
type

created_at
updated_at
```

## `tags`

```text
id
name
```

## `evidence_tags`

```text
evidence_id
tag_id
```

## `audit_events`

```text
id
action
entity_type
entity_id

metadata

created_at
```

---

# 22. Salvamento automático

O quadro deverá salvar alterações automaticamente.

Evitar fazer uma requisição para cada pixel movido.

Estratégia:

```text
Usuário arrasta card
        │
        ▼
Frontend atualiza imediatamente
        │
        ▼
espera ~500-1000 ms sem nova alteração
        │
        ▼
salva posição
```

Também é recomendável indicar o estado:

```text
● Salvando...
✓ Salvo
⚠ Erro ao salvar
```

---

# 23. Busca

A busca deve funcionar sobre:

- título;
- descrição;
- tags;
- nomes;
- fonte;
- nome do arquivo;
- observações.

Exemplo:

```text
Busca: "carro preto"
```

Resultado:

```text
3 evidências
2 notas
1 pessoa
```

---

# 24. Filtros

Filtros sugeridos:

```text
Tipo
Tags
Data
Fonte
Caso
Possui arquivo
Tamanho
Criado recentemente
```

Também permitir combinações.

Exemplo:

```text
Tipo: Imagem
Tag: veículo
Data: janeiro–março
```

---

# 25. Timeline

Uma segunda visualização importante será:

```text
WHITEBOARD ↔ TIMELINE
```

Na timeline:

```text
08:00 ─ Evento A
10:35 ─ Imagem
12:10 ─ Mensagem
14:30 ─ Vídeo
18:00 ─ Evento B
```

A mesma evidência poderá existir no quadro e na timeline sem duplicar o arquivo.

---

# 26. Segurança do login

Apesar de existir apenas um usuário, o login deverá ser implementado como autenticação real no servidor.

## Senha

O valor inicial solicitado é:

```text
<SENHA-INICIAL-REMOVIDA>
```

Mas no ambiente publicado deverá existir apenas um derivado seguro, por exemplo:

```text
AUTH_PASSWORD_HASH
```

armazenado como **Cloudflare Secret**.

Cloudflare recomenda usar Secrets, e não variáveis comuns, para informações confidenciais.

O segredo não deve entrar no Git.

---

# 27. Sessão

Depois do login:

```text
Set-Cookie:
session=<token>
HttpOnly
Secure
SameSite=Strict
```

Não salvar token de autenticação em:

```text
localStorage
```

quando for possível utilizar cookie HttpOnly.

### Logout

O logout deverá invalidar a sessão no servidor e apagar o cookie.

---

# 28. Proteções adicionais

Implementar:

- HTTPS obrigatório;
- rate limiting de tentativas de login;
- atraso progressivo após falhas;
- mensagens de erro genéricas;
- cookies HttpOnly;
- cookies Secure;
- SameSite;
- proteção CSRF para operações sensíveis;
- Content Security Policy;
- validação de MIME type;
- limite de upload;
- nomes internos aleatórios para arquivos;
- bucket privado;
- URLs temporárias;
- auditoria de ações críticas.

Nunca confiar somente na extensão:

```text
foto.jpg
```

Validar também o tipo real aceito pela aplicação.

---

# 29. Observação sobre o login compartilhado

Usar apenas:

```text
Lucas / <SENHA-INICIAL-REMOVIDA>
```

é possível e será mantido no MVP conforme solicitado.

Entretanto, todos os usuários autorizados serão tecnicamente a mesma identidade.

Isso significa que um histórico como:

```text
Lucas alterou a evidência
```

não permite saber qual pessoa física realizou a ação.

Por isso, caso futuramente seja importante saber **quem fez cada alteração**, a melhor evolução será manter o site sem cadastro público, mas criar individualmente contas previamente autorizadas pelo administrador.

Exemplo futuro:

```text
lucas
analista01
analista02
```

Sem qualquer botão de cadastro.

Essa mudança é opcional e não faz parte da primeira versão.

---

# 30. Hospedagem gratuita — recomendação principal

## Arquitetura Cloudflare

```text
                        INTERNET
                            │
                            ▼
                 Cloudflare Pages/Assets
                        FRONTEND
                            │
                            ▼
                    Cloudflare Worker
                       API + AUTH
                     /             \
                    /               \
                   ▼                 ▼
            Cloudflare D1      Cloudflare R2
              metadata            arquivos
```

### Responsabilidades

**Frontend**
- React;
- whiteboard;
- interface.

**Worker**
- autenticação;
- sessões;
- APIs;
- autorização para uploads/downloads.

**D1**
- casos;
- evidências;
- cards;
- conexões;
- tags;
- auditoria.

**R2**
- imagens;
- vídeos;
- PDFs;
- áudios;
- documentos.

---

# 31. Limites gratuitos relevantes da arquitetura recomendada

Valores consultados nas documentações oficiais em agosto de 2026.

## Workers Free

Aproximadamente:

```text
100.000 requests/dia
128 MB de memória
```

Para uma aplicação privada com poucos usuários, é uma margem razoável para começar.

## D1 Free

```text
5 GB de banco
5 milhões de linhas lidas/dia
100.000 linhas escritas/dia
```

## R2 Free Tier

```text
10 GB-month de armazenamento/mês
1 milhão de operações Class A/mês
10 milhões de operações Class B/mês
egress direto: gratuito
```

## Frontend estático

Requests de assets estáticos do Cloudflare Pages não entram na mesma cobrança normal das Functions.

---

# 32. Principal limitação do plano gratuito

O maior problema não será o whiteboard.

Será:

```text
VÍDEO
```

Vídeos consomem armazenamento rapidamente.

Exemplo:

```text
1 vídeo = 1 GB
10 vídeos = 10 GB
```

Portanto, o sistema deve possuir desde o começo uma tela:

## Armazenamento

```text
Utilizado       6.4 GB
Disponível      ~3.6 GB

█████████████░░░░░░ 64%
```

e uma tabela:

```text
Arquivo          Tipo       Tamanho
video-01.mp4     vídeo      1.2 GB
video-02.mp4     vídeo      830 MB
arquivo.zip      arquivo    520 MB
```

---

# 33. Alternativa: Supabase

Outra arquitetura possível:

```text
Cloudflare Pages
       │
       ▼
Supabase
├── Postgres
├── Auth
└── Storage
```

É mais simples para alguns projetos, porém é menos interessante neste caso se houver muitos vídeos.

No plano gratuito atual, o Supabase possui aproximadamente:

```text
Storage: 1 GB
Upload máximo por arquivo no Free: 50 MB
```

Isso é suficiente para:

- textos;
- thumbnails;
- imagens;
- PDFs pequenos.

Mas é bastante limitante para evidências em vídeo.

Por isso:

**Cloudflare R2 é a recomendação principal.**

---

# 34. Por que não usar GitHub Pages sozinho

GitHub Pages é ótimo para páginas estáticas.

Entretanto, não deve ser usado sozinho para este projeto porque não fornece o backend necessário para:

- validar login;
- proteger arquivos;
- manter sessões;
- autorizar downloads;
- salvar evidências com segurança.

Além disso, a documentação do GitHub deixa claro que Pages não é indicado para transações sensíveis como envio de senhas.

Pode ser usado para protótipos públicos sem dados reais, mas não é a arquitetura recomendada para o produto final.

---

# 35. Repositório

Estrutura recomendada:

```text
investigation-whiteboard/
│
├── src/
│   ├── components/
│   ├── features/
│   │   ├── auth/
│   │   ├── cases/
│   │   ├── board/
│   │   ├── evidence/
│   │   ├── search/
│   │   └── timeline/
│   │
│   ├── pages/
│   ├── stores/
│   ├── hooks/
│   ├── services/
│   └── types/
│
├── worker/
│   ├── auth/
│   ├── api/
│   ├── db/
│   ├── storage/
│   └── security/
│
├── migrations/
│
├── public/
│
├── tests/
│
├── package.json
├── wrangler.jsonc
├── vite.config.ts
└── README.md
```

---

# 36. API sugerida

## Auth

```text
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/session
```

## Casos

```text
GET    /api/cases
POST   /api/cases
GET    /api/cases/:id
PATCH  /api/cases/:id
DELETE /api/cases/:id
```

## Boards

```text
GET    /api/cases/:caseId/boards
POST   /api/cases/:caseId/boards

GET    /api/boards/:id
PATCH  /api/boards/:id
```

## Evidências

```text
GET    /api/cases/:caseId/evidence
POST   /api/cases/:caseId/evidence

GET    /api/evidence/:id
PATCH  /api/evidence/:id
DELETE /api/evidence/:id
```

## Whiteboard

```text
GET   /api/boards/:id/nodes
PATCH /api/boards/:id/nodes

POST   /api/boards/:id/edges
PATCH  /api/boards/:id/edges/:edgeId
DELETE /api/boards/:id/edges/:edgeId
```

## Upload

```text
POST /api/uploads/authorize
POST /api/uploads/complete
GET  /api/files/:id/access
```

---

# 37. Auditoria

Mesmo com login compartilhado, registrar:

```text
LOGIN_SUCCESS
LOGIN_FAILED

CASE_CREATED
CASE_UPDATED

EVIDENCE_CREATED
EVIDENCE_UPDATED
EVIDENCE_DELETED

FILE_UPLOADED
FILE_DOWNLOADED

EDGE_CREATED
EDGE_DELETED
```

Também registrar:

```text
timestamp
entity
action
session_id
```

Evitar registrar a senha ou tokens nos logs.

---

# 38. Backup

Implementar dois tipos.

## Backup de metadados

Exportar periodicamente:

```text
D1
  ↓
SQLite/SQL
```

## Backup de arquivos

Gerar inventário:

```text
R2
 ↓
lista de objetos
 ↓
manifest.json
```

Opcionalmente permitir exportar um caso:

```text
case-export/
├── case.json
├── evidence.json
├── board.json
└── files/
```

---

# 39. Exportação do caso

Funcionalidade muito recomendada.

Formato sugerido:

```text
case-001.zip
│
├── manifest.json
├── board.json
├── evidence.json
│
└── files/
    ├── image-001.jpg
    ├── video-001.mp4
    └── document-001.pdf
```

O `manifest.json` deverá conter os hashes dos arquivos.

Isso torna os casos menos dependentes da aplicação.

---

# 40. Atalhos de teclado

Sugestões:

```text
Ctrl/Cmd + K      Busca
Ctrl/Cmd + Z      Desfazer
Ctrl/Cmd + Shift+Z Refazer
Delete            Remover seleção
Ctrl/Cmd + A      Selecionar
Ctrl/Cmd + C      Copiar
Ctrl/Cmd + V      Colar
F                 Ajustar seleção/quadro
N                 Nova nota
E                 Nova evidência
```

---

# 41. Dark mode

Recomendado para este tipo de interface.

Características:

```text
background escuro
cards claramente separados
relações contrastantes
painéis laterais discretos
```

Evitar usar apenas cores para representar categorias.

Sempre combinar:

```text
cor + texto/ícone
```

---

# 42. Sugestões de interface

## Card compacto

```text
┌───────────────────────┐
│       IMAGEM          │
│                       │
│     thumbnail         │
│                       │
├───────────────────────┤
│ Câmera estacionamento │
│                       │
│ #veículo #entrada     │
└───────────────────────┘
```

## Card pessoa

```text
┌───────────────────────┐
│      [foto]           │
│                       │
│      Nome             │
│      Alias            │
│                       │
│ #pessoa #grupo-a      │
└───────────────────────┘
```

## Nota

```text
┌───────────────────────┐
│ Verificar relação     │
│ entre os arquivos     │
│ 12 e 17.              │
└───────────────────────┘
```

---

# 43. Sugestão: grupos

Permitir desenhar uma área em torno de vários cards.

Exemplo:

```text
┌── Grupo: Evento 01 ─────────────────┐
│                                     │
│   [Pessoa]  [Foto]  [Vídeo]         │
│       \       |       /             │
│          [Local]                    │
│                                     │
└─────────────────────────────────────┘
```

---

# 44. Sugestão: fontes

Cada evidência pode ter uma fonte.

Exemplos:

```text
Arquivo recebido
Site
Documento
Captura própria
Dispositivo
Email
Outro
```

Também permitir um campo de texto livre.

---

# 45. Sugestão: grau de confiança

Opcionalmente:

```text
Não avaliado
Baixo
Médio
Alto
Confirmado
```

Esse campo deve ser apenas uma classificação interna, não uma afirmação automática de veracidade.

---

# 46. Sugestão: favoritos

Permitir marcar evidências importantes:

```text
★
```

Filtro:

```text
Somente favoritos
```

---

# 47. Sugestão: caixa de entrada

Criar uma área chamada:

```text
INBOX
```

Todo arquivo recém-enviado aparece primeiro nela.

Fluxo:

```text
UPLOAD
  ↓
INBOX
  ↓
classificar
  ↓
adicionar tags
  ↓
colocar no quadro
```

Isso evita jogar arquivos diretamente no whiteboard sem organização.

---

# 48. Sugestão: biblioteca de evidências

O mesmo arquivo deve poder aparecer em vários quadros sem duplicar o arquivo.

```text
Evidence Library
        │
        ├── Board A
        ├── Board B
        └── Timeline
```

Todos apontam para a mesma evidência.

---

# 49. Sugestão: snapshots do whiteboard

Criar snapshots:

```text
Snapshot 01 — 02/08/2026
Snapshot 02 — 05/08/2026
Snapshot 03 — 08/08/2026
```

Permite recuperar uma organização anterior.

No MVP, pode ser simplificado como versões JSON periódicas.

---

# 50. Sugestão: modo apresentação

Permitir ocultar painéis:

```text
[FULLSCREEN]
```

e navegar somente pelo quadro.

Útil para revisar um caso visualmente.

---

# 51. Sugestão: painel "Itens sem conexão"

Mostrar evidências ainda isoladas.

```text
Sem conexão: 12
```

Isso pode revelar informações ainda não analisadas.

---

# 52. Sugestão: detecção de duplicados

Ao enviar um arquivo:

```text
calcular SHA-256
        │
        ▼
buscar hash existente
        │
        ├── encontrado → avisar
        │
        └── novo → salvar
```

Mensagem:

```text
Este arquivo já existe no caso.
```

---

# 53. Sugestão: IDs permanentes

Cada evidência deverá possuir um ID que nunca muda.

Exemplo:

```text
EV-000001
EV-000002
EV-000003
```

O nome exibido pode mudar.

O ID não.

Isso facilita referências em notas e exports.

---

# 54. Processamento de arquivos

Evitar processamento pesado na primeira versão.

## MVP

Browser pode gerar:

- hash;
- thumbnail básico de imagem;
- metadados simples.

Backend:

- armazena;
- valida;
- registra.

## Futuro

Processamento assíncrono pode gerar:

- thumbnails de vídeo;
- OCR;
- transcrição;
- previews;
- indexação de texto.

---

# 55. Estratégia offline/local

Opcionalmente usar IndexedDB para:

- cache do whiteboard;
- rascunhos;
- alterações temporárias;
- recuperação se a conexão cair.

Não usar o cache como única fonte de dados.

Servidor continua sendo a fonte principal.

---

# 56. Colaboração

Como haverá poucos usuários, **não implementar colaboração em tempo real no primeiro MVP**.

Começar com:

```text
salvamento automático
+
detecção simples de versão
```

Depois, se necessário:

```text
WebSockets
+
presença
+
cursores
+
edição simultânea
```

Isso reduz bastante a complexidade inicial.

---

# 57. Tratamento de conflitos

Adicionar versão nos registros:

```text
version = 7
```

Frontend envia:

```text
update where version = 7
```

Servidor salva:

```text
version = 8
```

Se outro usuário já tiver criado versão 8:

```text
CONFLICT
```

Assim evitamos sobrescrever silenciosamente alterações concorrentes.

---

# 58. MVP proposto

A primeira versão realmente utilizável deverá possuir:

### Autenticação

- [ ] Login `Lucas`
- [ ] senha validada somente no backend
- [ ] sessão segura
- [ ] logout
- [ ] rate limiting

### Casos

- [ ] criar
- [ ] editar
- [ ] listar
- [ ] arquivar

### Evidências

- [ ] texto
- [ ] imagem
- [ ] vídeo
- [ ] PDF/documento
- [ ] links
- [ ] notas
- [ ] tags
- [ ] fonte
- [ ] hash
- [ ] upload

### Whiteboard

- [ ] drag-and-drop
- [ ] zoom
- [ ] pan
- [ ] conectar nodes
- [ ] nomear relações
- [ ] excluir
- [ ] duplicar
- [ ] selecionar múltiplos
- [ ] mini mapa
- [ ] autosave

### Organização

- [ ] biblioteca
- [ ] busca
- [ ] filtros
- [ ] inbox

### Segurança

- [ ] arquivos privados
- [ ] URL temporária
- [ ] validação de sessão
- [ ] proteção dos endpoints
- [ ] CSP
- [ ] auditoria básica

---

# 59. Fases de desenvolvimento

## Fase 0 — Fundação

```text
React
Vite
TypeScript
Worker
D1
R2
```

Criar ambientes:

```text
local
production
```

---

## Fase 1 — Autenticação

Construir:

```text
/login
/api/auth/login
/api/auth/session
/api/auth/logout
```

Antes de qualquer evidência real ser armazenada.

---

## Fase 2 — Casos

Criar:

```text
Dashboard
Case CRUD
Board CRUD
```

---

## Fase 3 — Whiteboard

Adicionar:

```text
React Flow
Custom Nodes
Edges
Autosave
```

Primeiro trabalhar somente com cards de texto.

---

## Fase 4 — Evidence Library

Adicionar:

```text
Evidence CRUD
Tags
Search
Filters
```

---

## Fase 5 — Upload

Adicionar:

```text
R2
Presigned URLs
Upload progress
Validation
SHA-256
```

Começar com imagens e PDFs.

Depois ativar vídeos.

---

## Fase 6 — Segurança

Revisar:

```text
Auth
Permissions
Cookies
Headers
CORS
CSP
Upload
R2
Rate limiting
Logs
```

---

## Fase 7 — Backup e export

Adicionar:

```text
Export Case
Manifest
Hash verification
Backup procedures
```

---

## Fase 8 — Recursos avançados

Somente depois:

```text
Timeline
OCR
Transcrição
Mapas
Histórico visual
Colaboração real-time
```

---

# 60. Testes necessários

## Login

- senha correta;
- senha incorreta;
- usuário incorreto;
- sessão expirada;
- logout;
- muitas tentativas.

## Arquivos

- arquivo vazio;
- arquivo muito grande;
- MIME inválido;
- extensão falsa;
- upload interrompido;
- upload duplicado;
- exclusão;
- acesso sem sessão.

## Whiteboard

- mover card;
- mover vários cards;
- criar conexão;
- excluir conexão;
- zoom;
- quadro grande;
- centenas de nodes;
- reload;
- autosave;
- conflito de edição.

## Segurança

- endpoint sem sessão;
- URL expirada;
- acesso a arquivo de outro caso;
- cookies;
- CSRF;
- conteúdo malicioso em campos de texto.

---

# 61. Monitoramento

Dashboard administrativo simples:

```text
Casos
Evidências
Arquivos
Armazenamento usado
Uploads recentes
Erros recentes
Último backup
```

Sem necessidade de um sistema de observabilidade complexo no início.

---

# 62. Política de retenção

Definir estados:

```text
ATIVO
ARQUIVADO
LIXEIRA
EXCLUÍDO
```

Fluxo sugerido:

```text
Excluir
   ↓
Lixeira
   ↓
30 dias
   ↓
exclusão permanente
```

Para materiais importantes, o tempo deve poder ser configurado.

---

# 63. Melhor arquitetura para este projeto

## Recomendação final

```text
Frontend
React + TypeScript + React Flow
         │
         ▼
Cloudflare
         │
         ├── Static Assets / Pages
         │
         └── Workers API
                │
                ├── D1
                │     └── metadados
                │
                └── R2
                      └── arquivos
```

### Por que

- pequena quantidade de usuários;
- custo inicial potencialmente muito baixo;
- boa distribuição global;
- frontend e backend integrados;
- armazenamento apropriado para mídia;
- egress direto do R2 gratuito;
- D1 suficiente para metadados;
- fácil crescimento posterior.

---

# 64. Decisões técnicas recomendadas

| Item | Escolha |
|---|---|
| Frontend | React |
| Linguagem | TypeScript |
| Build | Vite |
| UI | Tailwind CSS |
| Whiteboard | React Flow |
| Estado | Zustand |
| API | Cloudflare Workers |
| Banco | Cloudflare D1 |
| Arquivos | Cloudflare R2 |
| Autenticação | Custom server-side |
| Sessão | Cookie HttpOnly |
| Deploy | Cloudflare |
| Hash de arquivo | SHA-256 |
| Banco local/cache | IndexedDB |
| Repositório | Git |

---

# 65. O que eu evitaria

Não começar com:

- inteligência artificial;
- OCR;
- colaboração real-time;
- microserviços;
- múltiplos bancos;
- Kubernetes;
- sistema complexo de permissões;
- indexação avançada;
- processamento pesado de vídeo.

Primeiro construir um excelente fluxo:

```text
ENTRAR
  ↓
CRIAR CASO
  ↓
IMPORTAR EVIDÊNCIA
  ↓
CLASSIFICAR
  ↓
COLOCAR NO QUADRO
  ↓
RELACIONAR
  ↓
PESQUISAR
  ↓
EXPORTAR
```

---

# 66. Sugestões que considero mais valiosas

Se houver tempo para recursos além do básico, priorizar nesta ordem:

1. **Inbox de evidências**
2. **hash SHA-256**
3. **busca e filtros**
4. **biblioteca separada do whiteboard**
5. **relações nomeadas**
6. **timeline**
7. **exportação completa do caso**
8. **snapshots/histórico**
9. **detecção de duplicatas**
10. **painel de uso de armazenamento**

Essas funcionalidades melhoram o produto mais do que adicionar efeitos visuais ou IA logo no começo.

---

# 67. Primeira versão sugerida da interface

Rotas:

```text
/login

/cases
/cases/:caseId

/cases/:caseId/board/:boardId

/cases/:caseId/evidence

/cases/:caseId/timeline

/storage

/settings
```

Para o primeiro deploy:

```text
/login
/cases
/cases/:caseId/board/:boardId
```

já é suficiente.

---

# 68. Critério para considerar o MVP pronto

O MVP estará pronto quando for possível:

1. abrir o site;
2. fazer login;
3. criar um caso;
4. abrir o whiteboard;
5. importar uma imagem;
6. importar um vídeo;
7. criar uma nota;
8. arrastar os três;
9. conectá-los;
10. nomear as relações;
11. recarregar a página;
12. ver tudo na mesma posição;
13. pesquisar a evidência;
14. abrir o arquivo original;
15. exportar os metadados do caso;
16. sair da conta;
17. não conseguir acessar o caso sem fazer login novamente.

---

# 69. Próximos documentos recomendados

Depois deste planejamento, os próximos artefatos úteis seriam:

```text
01-PLANEJAMENTO.md        ← este documento
02-ARQUITETURA.md
03-BANCO-DE-DADOS.md
04-API.md
05-SEGURANCA.md
06-UX-WHITEBOARD.md
07-ROADMAP.md
08-DEPLOY-CLOUDFLARE.md
```

Depois disso, o projeto pode ser convertido diretamente em tarefas de desenvolvimento.

---

# 70. Referências técnicas consultadas

As decisões de hospedagem e limites deste planejamento foram verificadas em documentação oficial disponível em agosto de 2026:

- Cloudflare Workers — Limits / Pricing
- Cloudflare Pages — Functions Pricing
- Cloudflare D1 — Pricing
- Cloudflare R2 — Pricing
- Cloudflare R2 — Presigned URLs
- Cloudflare R2 — Upload Objects
- Cloudflare Workers — Secrets
- Supabase — Billing / Storage Size
- Supabase — Storage File Limits
- GitHub Pages — Limits
- React Flow — Concepts, Custom Nodes e Custom Edges

Como planos gratuitos podem mudar, revisar as cotas oficiais antes de colocar dados reais no serviço.
