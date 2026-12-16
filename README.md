# Plataforma de Replays — Telas

Telas da plataforma SaaS de replays esportivos para arenas: o jogador
aperta a botoeira na quadra, o replay é gerado e ele assiste, baixa e
compartilha pelo celular via QR Code.

> Estado: **protótipo para testes**, com dados simulados identificados.
> Nada aqui está em produção.

## Telas

- **Painel da arena** — quadras com status de câmera/botoeira, replays
  recentes com visualizações/downloads, prévia do overlay (logo da arena
  + patrocinadores) e QR Code por quadra. Trocar de arena troca quadras,
  replays, números e overlay (separação entre arenas).
- **Portal do jogador** — formato de celular, lista apenas replays
  **públicos e dentro da validade** (expirados e não públicos não
  aparecem), filtro por data/horário, player com play/pausa e
  baixar/compartilhar/favoritar.

## Rodar localmente

```bash
python3 -m http.server 5173
# abra http://localhost:5173/?demo=1
```

Sem `?demo=1`, o portal consome a API pública da plataforma
(`GET /public/arenas/:slug/replays`), por exemplo:
`http://localhost:5173/?slug=SUA-ARENA&api=http://localhost:3001`

## Arquitetura da plataforma (resumo)

- **Edge Agent** na arena (mini PC/Raspberry Pi): câmera RTSP, buffer
  circular, corte do replay com overlay, upload resiliente para
  armazenamento de objetos (R2/S3) com fila offline.
- **Botoeira** ESP32 na quadra dispara o replay; fila offline na memória.
- **Backend** multi-tenant: arenas, quadras, dispositivos com chave
  revogável, replays com expiração, overlay por quadra.
- **Portal do jogador** por QR Code, sem login para assistir.

## Pendências honestas

- Firmware da botoeira ainda não testado em ESP32 de bancada.
- Portal ainda não testado contra a API real com banco de dados.
- Login/RBAC do painel e endpoint de dashboard com dados reais pendentes.

## Autor

Adilson de Lima Santos — suporte de TI N1/N2, redes, Windows e Linux,
monitoramento NOC e CFTV. Projeto de portfólio.
