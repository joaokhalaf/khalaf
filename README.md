# joaokhalaf.dev

Portfólio em português (`/`) e inglês (`/en`), feito com [Astro](https://astro.build) e [Tailwind CSS](https://tailwindcss.com) e servido na Cloudflare. O idioma segue o navegador de quem visita: `src/worker.ts` lê o `Accept-Language` e entrega a página certa. O `pnpm dev` não roda o Worker; use `pnpm build` e `pnpm preview` para testar isso.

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
- Cidade, em WebGL: `src/scripts/scenery/` desenha e pinta as camadas num Web Worker, com a luz de `src/scripts/light.ts`; `src/scripts/painting.ts` manda as ordens a partir da página
- Cachorro e bolinha: `src/scripts/dog.ts` e `src/scripts/ball.ts`
- Decisões de design: `DESIGN.md`
