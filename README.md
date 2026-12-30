# Patrulha do Rio

Jogo arcade em pixel art para o navegador. Você pilota um hidroavião rio acima, no meio da floresta: derrube os contrabandistas, não encoste nas margens, cuide do combustível e destrua a comporta da barragem no fim de cada trecho.

![Tela do jogo](docs/tela-jogo.png)

## Como jogar

| Tecla | O que faz |
|---|---|
| ← → ou A D | Desviar para os lados |
| ↑ ou W | Acelerar |
| ↓ ou S | Frear |
| Espaço ou Z | Atirar (ou ligue o tiro automático em Ajustes) |
| P ou Esc | Pausar |

No celular aparecem botões na tela, em pé ou deitado, e o tiro automático já vem ligado.

- **Combustível** cai o tempo todo. Voe por cima de uma **balsa-posto** para encher o tanque. Atirar nela dá 80 pontos, mas o posto some.
- **Lancha** 30 pontos · **helicóptero** 60 · **jato** 100 · **comporta da barragem** 500 (3 tiros).
- Encostar na margem, numa ilha, num inimigo ou na barragem derruba o avião.
- Destruir a comporta guarda o ponto de retorno: se cair, você recomeça do começo daquele trecho, com o tanque cheio.
- O rio é gerado trecho a trecho: cada um mais estreito e com mais inimigos. A cada 10.000 pontos, um avião extra.

## Conta, recordes e ranking

Como os outros jogos (Trilha, Damas, Dominó, H-Racer, Pega-Ladrão), pede entrada com **e-mail e senha**. Na conta ficam os ajustes, o recorde e as estatísticas (partidas, trecho mais longe, inimigos abatidos, barragens, abastecimentos, tempo de voo). O ranking mostra as 20 maiores pontuações, uma por conta.

As contas ficam em arquivos JSON na pasta `data/`, bloqueada pelo `data/.htaccess`. Senhas com `password_hash`, limite de tentativas de login e recusa de pontuação impossível. Login com Google é opcional: crie `data/config.json` com `{"google_client_id": "..."}`.

## Instalar na hospedagem

1. Crie a pasta do jogo no site (ex.: `public_html/patrulha-do-rio`). Precisa de PHP 8.
2. Envie o `atualizador.php`, abra-o no navegador e clique em **Atualizar agora**: ele baixa o jogo do GitHub.
3. Dê permissão de gravação (755 ou 775) à pasta `data`, se pedir.

Para atualizar depois, abra o `atualizador.php` de novo. Ele nunca mexe em `data/`.

Para testar no computador sem PHP: `python3 -m http.server` na pasta e abra `http://localhost:8000` (o jogo abre sem conta).

## Testes

```bash
node tests/game_test.mjs
```

## Licença

GPL-3.0-or-later. Código, arte em pixel e música feitos para este jogo, com ajuda de IA (Claude, da Anthropic). Jogo original inspirado no estilo dos jogos de avião em rio dos anos 80; nome, arte, fases e regras são próprios.
