# Whiteboard Privado de Investigacao

MVP inicial para organizar casos, evidencias e relacoes visuais em um whiteboard privado.

## Rodar localmente

```bash
npm install
npm run dev
```

## Credencial inicial

Usuarios disponiveis:

- `Lucas`
- `Jessica`
- `Gabriela`
- `Matheus`

As senhas devem ser configuradas no backend/Worker como hashes, nao em texto puro. Para desenvolvimento do Worker:

```bash
wrangler secret put AUTH_USERS_SHA256_JSON
wrangler secret put SESSION_SECRET
```

Formato de `AUTH_USERS_SHA256_JSON`:

```json
{
  "Lucas": "<SHA-256 da senha>",
  "Jessica": "<SHA-256 da senha>",
  "Gabriela": "<SHA-256 da senha>",
  "Matheus": "<SHA-256 da senha>"
}
```

O arquivo `worker/index.ts` deriva a senha recebida, compara com o hash do usuario no servidor e cria sessao por cookie HttpOnly.

## Scripts

- `npm run dev`: inicia o Vite.
- `npm run build`: compila TypeScript e gera build.
- `npm run lint`: executa ESLint.

## Nota sobre esta versão pública

Os hashes de senha usados no fallback de desenvolvimento (`src/services/auth.ts`) e a senha inicial citada no documento de planejamento foram removidos. Para rodar localmente sem o Worker, preencha `devPasswordHashes` com o SHA-256 das suas próprias senhas de teste.

---

Se este projeto te ajuda, você pode apoiar com um café: [buymeacoffee.com/lucasleria](https://buymeacoffee.com/lucasleria)
