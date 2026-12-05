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

<div align="center">

<a href="https://buymeacoffee.com/lucasleria"><img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=20&pause=1200&color=F59E0B&center=true&vCenter=true&width=420&lines=Gostou+do+projeto%3F;Me+pague+um+caf%C3%A9+%E2%98%95" alt="Gostou do projeto? Me pague um café"></a>

<a href="https://buymeacoffee.com/lucasleria" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>

</div>
