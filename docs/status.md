# Estat del projecte

Actualització: 2026-10-01, Europe/Madrid.

## Fet

- Arquitectura, stack i estructura definits amb en Jordi.
- Ubicació local acordada: `/Users/jordi/Projectes/brevo-miniapp`.
- Documentació oficial de compte i estadístiques Brevo consultada.
- SSH al servidor `macmini` comprovat: Linux x86_64, Docker i Git disponibles.
- Docker Compose v5.5.1 i xarxa Docker externa `web` verificats.
- Contenidors Caddy i Cloudflare Tunnel en execució.
- Accés del servidor a `https://api.brevo.com/v3/account` comprovat:
  resposta HTTP 401 sense credencials. Això només verifica connectivitat.
- Compte GitHub autenticat comprovat: `jvilagi`.
- Fitxers inicials, instruccions persistents i exclusions de secrets preparats.

## Pendent

- Registrar la carpeta com a projecte local de Codex. Els instruments
  disponibles en aquest xat no permeten afegir directament un projecte local.
- Configurar les dues API keys en un fitxer privat fora del repositori.
  Indicar-ne la ubicació; no enganxar les claus al xat.
- Verificar els plans, saldos, canals d'enviament, semàntica de mètriques
  i fus horari amb els dos comptes reals.
- Recollir les indicacions d'en Jordi abans del disseny de la interfície.
- Inicialitzar aplicacions, dependències i proves.
- Crear el repositori GitHub propi; el nom proposat és `brevo-miniapp` i
  la visibilitat proposada és privada. Encara no està creat ni connectat.
- Decidir el subdomini i preparar el desplegament.

## Límits de la verificació

No s'han consultat els comptes Brevo amb autenticació. No s'han enviat
correus ni modificat recursos Brevo. Tampoc s'ha desplegat aquesta app
ni s'han canviat serveis, DNS, proxy o configuració del servidor.

## Continuació

En cada tasca nova cal recomanar model i esforç i esperar l'OK d'en Jordi.
L'OK per inicialitzar aquest repositori no substitueix l'OK per començar
el disseny o una altra tasca. L'auditoria de comptes ja havia estat
aprovada, però continua pendent de les credencials.
