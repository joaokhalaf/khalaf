# joaokhalaf.dev

Portfólio em português (`/`) e inglês (`/en`), feito com [Astro](https://astro.build) e servido como site estático na Cloudflare.

```bash
pnpm install
pnpm dev        # http://localhost:4321
pnpm lint
pnpm typecheck
pnpm build      # gera dist/
pnpm preview    # serve dist/ com as regras da Cloudflare
pnpm run deploy # build e publicação (precisa de `wrangler login`)
```

- Textos: `src/data/copy.ts`
- Projetos: `src/data/projects.ts`
- Decisões de design: `DESIGN.md`
