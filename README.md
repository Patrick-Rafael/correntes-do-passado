# Correntes do Passado

Diário interativo de uma campanha de RPG de terror e investigação que se passa em **São Dimas do Vale**, uma cidade pequena do interior cercada por serras e por uma barragem.

Os jogadores exploram o mapa da cidade no escuro, com uma lanterna, sob chuva e neblina. Os lugares que o grupo já visitou aparecem como luzes acesas. Ao clicar num deles, a câmera mergulha no mapa, a névoa fecha a tela e se abre de novo já dentro do local, com a foto do lugar, um dossiê datilografado e as fichas das pessoas que vivem ali. Os lugares ainda não explorados ficam trancados com corrente e cadeado.

<!-- Coloque aqui um GIF da transição com névoa: docs/transicao.gif -->

## O que tem

- **Mapa explorável** com arrastar, pinça e roda do mouse, lanterna que segue o cursor (ou o dedo), botão para acender o mapa inteiro, e chuva e neblina passando sobre a cidade.
- **Transição com névoa** coreografada com GSAP entre o mapa e cada local, nos dois sentidos.
- **Dossiê de cada local** com texto em máquina de escrever, chuva nos lugares chuvosos e som ambiente próprio.
- **Foto do local em tela cheia**, inteira, com arrastar, pinça, roda do mouse e toque duplo para ampliar. No celular, onde o dossiê cobre boa parte da foto, basta tocar nela.
- **Fichas de NPC** em estilo arquivo policial, com a afinidade de cada NPC com os investigadores: um pedaço de corrente de até 6 elos, mútuo, e uma nota curta opcional.
- **Som ambiente e de interface** a partir de gravações reais de domínio público (Freesound, CC0), desligado por padrão.
- **Leve no celular:** em telas de toque os desfoques animados viram escurecimento, o granulado sai e a chuva fica mais rala, para manter a animação fluida.
- **Painel do mestre** que roda só localmente: edita locais, NPCs, investigadores e afinidades, posiciona locais clicando no mapa, converte fotos para WebP e publica no GitHub com um botão.

## Tecnologia

Vite, React e TypeScript. Animações com [GSAP](https://gsap.com). Ícones de [Phosphor](https://phosphoricons.com). Fontes IM Fell English, Special Elite e Courier Prime via Fontsource. Imagens convertidas com sharp. Publicação automática no GitHub Pages por GitHub Actions.

## Rodando

```bash
npm install
npm run dev        # o site, em http://localhost:5173/correntes-do-passado/
npm run admin      # o painel do mestre
```

### Fluxo do mestre

1. Coloque as fotos novas em `originais/locais/` ou `originais/retratos/` (ou envie pelo painel).
2. `npm run admin` e edite o que precisar.
3. Clique em **Publicar**. O GitHub Actions gera o site e ele se atualiza em 1 a 2 minutos.

As fotos originais em alta resolução ficam em `originais/`, fora do git. O site usa as versões WebP de `public/img/`, geradas com `npm run imagens`.

Os sons seguem a mesma ideia: as gravações baixadas ficam em `sons-brutos/` (fora do git) e `npm run sons` corta, emenda o loop sem estalo, normaliza o volume e grava os MP3 leves em `public/sons/` (requer `ffmpeg` no PATH).

## Créditos

Nada de textura, objeto ou som foi desenhado ou sintetizado em código: tudo vem de bibliotecas públicas.

**Sons** ([Freesound](https://freesound.org), todos CC0)

| Uso | Gravação | Autor |
| --- | --- | --- |
| Chuva | [177479](https://freesound.org/s/177479/) | unfa |
| Zumbido do mapa | [845391](https://freesound.org/s/845391/) | bassimat |
| Cemitério | [563572](https://freesound.org/s/563572/) | Cinetony |
| Hospital | [454098](https://freesound.org/s/454098/) | kyles |
| Delegacia | [753584](https://freesound.org/s/753584/) | LukaCafuka |
| Estação | [612933](https://freesound.org/s/612933/) | felix.blume |
| Tecla de máquina de escrever | [380137](https://freesound.org/s/380137/) | yottasounds |
| Papel | [842492](https://freesound.org/s/842492/) | khenshom |
| Porta | [244425](https://freesound.org/s/244425/) | Aiyumi |
| Corrente | [401622](https://freesound.org/s/401622/) | Roxis_Boy |

**Texturas** de [ambientCG](https://ambientcg.com) (CC0): Paper005 e Cardboard004.

**Objetos** de [Pixabay](https://pixabay.com) (Licença Pixabay): cadeado, corrente, clipe, fita adesiva, silhueta, mancha de café e névoa.

A arte de Alice Oliveira é da própria jogadora.

## Licença

O código está sob a licença MIT. As imagens, a arte dos personagens, os textos da campanha e os dados em `public/img/` e `src/data/` não estão licenciados para reuso: todos os direitos reservados aos autores.
