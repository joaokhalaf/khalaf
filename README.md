# joaokhalaf.dev

Portfólio em português (`/`) e inglês (`/en`), feito com [Astro](https://astro.build) e [Tailwind CSS](https://tailwindcss.com) e servido como site estático na Cloudflare.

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
- Seções e a estação de cada uma: `src/data/sections.ts`
- Cores e animações do Tailwind: `src/styles/global.css`
- Cidade, em WebGL: `src/scripts/painting.ts` pinta as camadas de `src/scripts/scenery/` com a luz de `src/scripts/light.ts`
- Cachorro e bolinha: `src/scripts/dog.ts` e `src/scripts/ball.ts`
- Decisões de design: `DESIGN.md`
