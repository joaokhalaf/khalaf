# DESIGN.md · Portfólio João Khalaf

> Se este arquivo e o código discordarem, vale o código até a decisão do dono. Registre o conflito em Perguntas em aberto.

## Product
Site pessoal para conseguir emprego e atrair freelas. Recrutadores, tech leads e clientes precisam entender rápido o que ele faz, ver projetos pessoais e entrar em contato. Trabalho atual: Método 12P. A Fitofórmula aparece como experiência anterior. Apresentação: desenvolvedor full-stack, sem foco em frontend. A faculdade não aparece.

## Audience and voice
Brasil e exterior, em português e inglês, com troca de idioma. Primeira pessoa, frases curtas (assumed).

## Mood
Words: preciso e técnico, calmo e editorial, ousado e expressivo. Never like: terminal falso, landing de SaaS, template de dev.

## Brand
Hoje: laranja, JetBrains Mono e a assinatura "j. khalaf". Manter isso (assumed). Gosta de fundos animados, clima de anime, ASCII e 3D pixelado.

## References
- Imagem enviada — take: fundo em ASCII art; avoid: a janela de terminal (assumed).
- baicheramy.com — take: disponibilidade no topo, copiar e-mail, troca de idioma (assumed); avoid: em aberto.
- justinschueler.com — take: tom editorial (assumed); avoid: em aberto.
- bero.land — take: fonte mono e PT/EN (assumed); avoid: em aberto.
- ja.mt — take: simplicidade (assumed); avoid: em aberto.
- deeplakhani.co — take: coluna com linhas finas e projetos por ano (assumed); avoid: em aberto.
- jinny-lee.com — take: bicho pixelado que corre no topo e paisagem em dithering no rodapé; avoid: ficar parecido com o site dela no layout ou na tipografia (dono, 2026-12-23).

## Constraints
Celular e computador, WCAG AA, `prefers-reduced-motion` respeitado (assumed). Tema claro por padrão, escuro opcional (assumed).

## Decisions log
- 2026-12-23 — Cena forte no topo e conteúdo calmo depois — quem contrata precisa ler sem esforço.
- 2026-12-23 — Três direções no Claude Design com 3 projetos fictícios — pedido do dono, antes de fechar marca e fundações.
- 2026-12-23 — Direção A, com a mesma animação em uma página pequena: coluna estreita, texto pequeno e muito espaço vazio — escolha do dono, na linha das referências.
- 2026-12-23 — A3: só um ícone pixelado no topo e a animação ASCII no rodapé — pedido do dono, inspirado no site da Jinny Lee.
- 2026-12-23 — O ícone é um gato branco de cachecol laranja, repetido na aba e na cena do trem noturno (assumed) — liga topo, rodapé e aba.
- 2026-12-23 — A4: coluna branca entre linhas finas, texto pequeno, entrada em sequência e cena em dithering no rodapé, com tema escuro opcional — pedido para ficar mais perto da Jinny Lee e das outras referências.
- 2026-12-23 — A5: serifa Newsreader no nome e nos títulos, trilhos tracejados, menu em pílula, capas de projeto animadas, bilhete de trem 3D no contato e troca dia/noite que dissolve em pixels — pedido de "design premium" e mais animações.
- 2026-12-23 — Sem legendas explicativas nem rótulos redundantes (dica da cena, nota de exemplo, "Contato" acima do título, assinatura no rodapé) — pedido do dono.
- 2026-12-23 — A6: uma linha de trem estrutura a página, o trem anda com a rolagem, para em cada projeto e chega ao bilhete laranja. Família única Archivo, com a largura das letras animada. Gato anda sobre o nome. Saem coluna estreita, serifa, tracejados e menu em pílula — pedido do dono: menos parecido com a Jinny Lee, mais premium, mais animação, outra tipografia.
- 2026-12-23 — A7: sai o trem (cena, trilho e bilhete), porque não tem relação com o dono. O traçado que acompanha a rolagem fica, agora como o cachecol do gato que desfia. Volta a coluna pequena com muito branco. Nome sem animação. Projeto é só print e link para GitHub ou site, com o print surgindo em pixels — pedido do dono.
- 2026-12-23 — Tipografia: Jacquard 24 (gótica em pixel) em nome e títulos, em múltiplos de 24px, e Instrument Sans no texto (assumed) — o dono achou as anteriores simples demais.
- 2026-12-23 — A8: escala medida nas referências (texto 15px, títulos 24px, nome 48px, coluna de 540px), fundo levemente quente, prints empilhados como fotos (Jace), mais de um print por projeto com progresso (Ramy), contatos com linha pontilhada (Bero) e links sublinhados pelo fio (Justin) — o dono gostou da A7, mas achou a tipografia grande e pediu para olhar além da Jinny Lee. Prefere Ramy e Jace.
- 2026-12-23 — Telas do projeto só se mexem com o mouse em cima e param ao sair, um projeto por vez; no toque, só o que está no centro da tela (assumed) — pedido do dono.
- 2026-12-23 — A9: cursor muda por área. Projeto: etiqueta de vidro com nome e resumo (Justin), e os outros projetos desfocam. Cena: o mouse vira o novelo e o gato pula atrás (ideia da Jinny). Link de empresa: cartão com print (Deep) — pedido do dono. O voo em profundidade do Justin fica de fora, por serem poucos projetos.
- 2026-12-23 — A9 aprovada, com os dados novos: Método 12P como trabalho atual, com print do site no cartão, e sem a faculdade — pedido do dono.
- 2026-12-23 — A10: sai o gato, entra um shiba de cachecol laranja, preto no tema claro e branco no escuro, com cara de anime (olho com brilho, bochecha rosada, boca ω). Desenho em 24×24 com pixels de 2px, a mesma grade do nome. Ícone da aba: só o rosto, em 16×16, com versão para aba escura — pedido do dono (cachorrinho ou algo mais anime, sem perder o profissionalismo); a raça é (assumed).
- 2026-12-23 — A11: coluna de 440px, texto 14px (medida do Jace) e fio a 26px do texto, tudo centralizado. Rolagem com inércia na roda do mouse e no link de contato; teclado, toque e animações reduzidas seguem nativos. O rodapé fica preso no fundo e a página sobe por cima dele, com borda em pixels, até revelar a cena; o cachorro espera no centro — pedido do dono.
- 2026-12-23 — Projetos no hover: espera 0,18s para ativar, 5s por tela e troca mais lenta, contados em segundos e não em quadros (monitor de 144 Hz acelerava). O projeto ativo é o que está sob o mouse, mesmo rolando com ele parado; o do centro da tela só vale no toque — pedido do dono.
- 2026-12-23 — A11 aprovada. Conteúdo real a partir do currículo: full-stack, e-mail profissional e três projetos (Periodic Gym, GameVote, Agenda Tech Brasil como contribuição open source). Atualização pedida pelo dono; telefone fica fora (assumed).
- 2026-12-24 — Implementação em Astro, 100% na Cloudflare, no lugar do Next.js — escolha do dono. Endereço principal `joaokhalaf.dev`, português em `/` e inglês em `/en`. O tema escolhido fica salvo no navegador (assumed).
- 2026-12-24 — A imagem de compartilhamento passa a ser o shiba com o nome, no lugar do print do site antigo (assumed).

## Open questions
- Periodic Gym: falta print real e link (hoje é uma ilustração).
- Currículo em PDF para baixar? O arquivo atual mostra o telefone.
