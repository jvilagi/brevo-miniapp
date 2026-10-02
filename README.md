# Brevo MiniApp

PWA de consulta de dos comptes Brevo des d'una única pantalla, pensada
especialment per a iPhone. Les targetes desplegables mostren consum,
saldo, estadístiques i evolució diària dels últims set dies.

## Estat

Base executable local inicialitzada: React + TypeScript + Vite, backend
Fastify sobre Node.js 24 i contractes públics compartits. La interfície
mobile-first utilitza la paleta de Brevo, amb accés privat, dues targetes
desplegables, estadístiques i gràfic SVG dels set dies. El backend ja té
accés privat, lectura real dels dos comptes, cache de 60 segons i errors
parcials, verificats amb 27 proves i una consulta real autenticada.
Hi ha 4 proves de presentació i verificació de la interfície en Chrome
mòbil/escriptori. PWA amb manifest, icones i service worker exclusivament
estàtic, comprovada sense connexió, en reprendre i en acceptar una
actualització. Desplegada el 2026-10-01 a
[brevo.jordi-lab.com](https://brevo.jordi-lab.com), amb la contrasenya
personal ja configurada. Falta la prova manual en iPhone/Safari real.

Actualització desplegada el 2026-10-01: login simplificat i
paleta ajustada a les captures de l'aplicació Brevo, logotip SVG oficial,
icones de controls de traç fi i noves icones PWA. Els recursos de marca
de tercers estan identificats a `NOTICE`; abans de publicar el repositori
cal verificar-ne els permisos de redistribució. Versió activa:
`20261001t204904z-47f36fd8`; la versió anterior es conserva al servidor.

La semàntica inicial de plans, saldo i estadístiques s'ha documentat a
[`docs/brevo-api-validation.md`](docs/brevo-api-validation.md). Els saldos,
el consum i el fus horari GMT+2 s'han contrastat amb la interfície de
Brevo. En Jordi ha indicat utilitzar la paleta de Brevo; vegeu
[`docs/design.md`](docs/design.md).

## Ubicació i Codex

Carpeta local: `/Users/jordi/Projectes/brevo-miniapp`.

Cal afegir aquesta carpeta com a projecte local a Codex. Crear la carpeta
o inicialitzar Git no la registra automàticament a l'app.
Les instruccions persistents per als xats del projecte són a `AGENTS.md`.

## Estructura

```text
apps/web/            Frontend React + TypeScript + Vite
apps/api/            Backend Fastify + TypeScript
packages/contracts/ Contractes públics compartits entre frontend i backend
docs/               Arquitectura, estat i decisions
deploy/             Configuració versionable de desplegament
```

El backend inclou normalitzadors provats per als règims Free/prepagament,
les mètriques desconegudes i els períodes de set dies. `GET /api/accounts`
consulta Brevo només després d'autenticar una sessió; sense sessió retorna
`401`. Les claus i les respostes completes no s'envien al navegador.

## Desenvolupament

Per utilitzar els teus propis comptes, segueix la
[guia d'instal·lació pas a pas](docs/installation.md): dependències,
creació de les dues claus Brevo, fitxer privat, contrasenya i arrencada.
Cada instal·lació és independent; no utilitza les claus de l'autor.

Requisit: Node.js 24 LTS, indicat a `.node-version`. Versions de
dependències fixades i arbre d'instal·lació a `package-lock.json`.

Des de la carpeta del projecte:

```bash
npm ci --include=optional
npm run dev
```

Pàgina local: `http://127.0.0.1:5174/`. Vite redirigeix `/api` al backend
local del port 3000. El 5174 evita el túnel SSH existent al port 5173.
Els dos serveis escolten només a localhost; atura'ls amb `Ctrl+C`.
Si un port està ocupat, la comanda falla sense desplaçar-se a un altre.

Comprovacions i compilació:

```bash
npm run check
```

Inclou comprovació de tipus, 31 proves (27 API + 4 presentació), compilació dels tres paquets i
comprovació de separació entre frontend, contractes i secrets.
També es poden executar per separat `npm test`, `npm run typecheck` i
`npm run build`.

`npm run test:ui` i `npm run test:pwa` executen proves de navegador amb
dades sintètiques; requereixen Playwright i Chrome. `node
scripts/check-deployed.mjs` comprova la PWA publicada sense contrasenya.
Configuració del navegador: [`apps/web/README.md`](apps/web/README.md).

Per iniciar només l'API local compilada es pot executar `npm start`.
El servidor conjunt de producció requereix frontend compilat,
contrasenya configurada i un proxy HTTPS per a les cookies segures:

```bash
npm run build
NODE_ENV=production npm start
```

El servidor intern escolta a `127.0.0.1:3000`; el proxy ha de publicar
el mateix origen HTTPS configurat a `PUBLIC_ORIGIN`. Aquest recorregut
ja està desplegat i verificat a `macmini`. El mode local amb `npm run dev`
utilitza una cookie no Secure, exclusivament a localhost.

## Secrets

`deploy/accounts.env.example` és la plantilla buida per a les dues API
keys. `.env.example` enumera les variables admeses; no és un fitxer
d'arrencada ni s'ha de copiar amb secrets dins del projecte. Els valors
reals es guarden fora del repositori i només els llegeix el backend.
No enganxis claus al xat ni les desis en captures, logs o informes públics.
`.gitignore` i `.dockerignore` exclouen els fitxers de secrets habituals.

Prepara el teu `~/.config/brevo-miniapp/accounts.env`, amb permisos
`0600`, seguint la [guia](docs/installation.md). Conté les variables
`BREVO_ACCOUNT_1_API_KEY` i `BREVO_ACCOUNT_2_API_KEY`. L'API
carrega automàticament aquest fitxer, però no consulta Brevo fins que rep
una petició autenticada. Sense una clau, el compte queda no disponible;
sense configuració d'accés, cap compte és accessible.

Defineix la contrasenya en el teu terminal, sense enganxar-la al xat:

```bash
npm run setup:auth
```

Demana una contrasenya de 12–256 caràcters dues vegades amb entrada
oculta. Desa només un hash scrypt i un secret aleatori de sessió a
`~/.config/brevo-miniapp/auth.env` amb permisos `0600`; mai sobreescriu
un fitxer existent. Reinicia `npm run dev` després i entra amb la
contrasenya a la pantalla d'accés. Si ja tens `auth.env`, no cal repetir
la comanda ni canviar la contrasenya existent.

Es poden indicar altres fitxers privats amb `BREVO_SECRETS_FILE` i
`AUTH_SECRETS_FILE` (camins absoluts fora del checkout, fitxers regulars
del mateix usuari amb permisos restringits). El backend també admet
injecció de variables des de l'entorn privat de producció. No carrega
automàticament `.env` dins del projecte. `BREVO_TIMEZONE=Etc/GMT-2`
representa el GMT+2 verificat a Brevo; no canvia automàticament amb el
canvi d'hora europeu. Cal verificar el fus de Brevo abans de canviar-lo.

Vite té desactivada la càrrega de `.env` i la comanda conjunta de
desenvolupament elimina les variables de secrets de l'entorn del procés
frontend. L'API retorna errors genèrics i no registra les peticions.
Les respostes API i l'HTML porten `Cache-Control: no-store`. El service
worker desa una llista tancada d'HTML estàtic, JS, CSS, manifest i icones;
mai API, sessions, contrasenyes ni respostes autenticades. Els recursos
compilats sota `/assets/` també tenen memòria cau HTTP immutable.
Detalls dels endpoints i límits: [`apps/api/README.md`](apps/api/README.md).

## Desplegament

Servidor `macmini`, amb Docker Compose i xarxa externa `web`. El
contenidor `brevo_miniapp` serveix interfície i API amb Node.js 24.21.0;
el Caddy existent i Cloudflare Tunnel gestionen l'entrada pública.

Ubicació: `/opt/docker/projects/brevo-miniapp/`. Versions identificades
amb data i hash sota `releases/`; `src` apunta a la versió activa.
Secrets i configuració privats separats sota `private/` amb permisos
restringits, fora de les versions i de la imatge Docker.
HTTPS, sessió configurada, comptes protegits, manifest, icones, worker,
mode offline i represa comprovats al domini públic. Els dos comptes
s'han llegit també des del contenidor amb GET, sense exposar credencials.
El repositori GitHub propi continua pendent. No s'ha creat cap commit nou.

## Instal·lació a l'iPhone

Obre el domini amb Safari, toca Compartir → Afegeix a la pantalla d'inici.
Si apareix «Obre com a app web», activa-ho i toca Afegeix.
[Indicacions oficials d'Apple](https://support.apple.com/ca-es/guide/iphone/iphea86e5236/ios).
Entra amb la contrasenya ja configurada. La instal·lació física i la
prova de Safari a l'iPhone d'en Jordi encara no s'han realitzat.
Sense connexió només hi ha la interfície estàtica; les dades requereixen
xarxa i una sessió vàlida. L'actualització d'una versió es demana a l'usuari.

Operació, versions, permisos i procediment de retorn a una versió
anterior: [`deploy/README.md`](deploy/README.md).

## Autoria i llicència

Autor: **Jordi Vilà**. El codi i la documentació originals de Brevo MiniApp
s'ofereixen sota **PolyForm Noncommercial License 1.0.0**, amb el text
oficial íntegre i sense modificacions a [`LICENSE`](LICENSE).
Identificador SPDX: `PolyForm-Noncommercial-1.0.0`.
L'avís d'autoria és a [`NOTICE`](NOTICE).

La llicència permet utilitzar, modificar i redistribuir el programa per
a finalitats no comercials. Inclou usos personals i els usos de les
organitzacions que enumera la clàusula «Noncommercial Organizations»:
entitats benèfiques, institucions educatives, organismes públics de
recerca, de seguretat o salut, de protecció ambiental i institucions
governamentals, independentment del finançament. Per tant, no és una
prohibició absoluta de qualsevol ús per una empresa o organització.

En redistribuir qualsevol part del programa, amb modificacions o sense,
cal transmetre la llicència o el seu URL oficial i l'avís que comença amb
`Required Notice:` de `NOTICE`. La llicència no exigeix mostrar un crèdit
visible dins de la interfície ni publicar les modificacions.

Per a usos comercials que no estiguin coberts per les finalitats permeses,
cal obtenir una autorització separada de Jordi Vilà abans d'utilitzar el
programa. Aquesta autorització no es concedeix amb el repositori; les
condicions, incloses les econòmiques, s'han d'acordar per separat.

Aquest resum és informatiu: preval el text de `LICENSE`. És codi
disponible amb restriccions no comercials (*source-available*), no una
llicència de programari lliure o *open source*. Les dependències i els
materials de referència de tercers conserven les seves pròpies llicències
i avisos. És un projecte independent, no un producte oficial de Brevo;
la llicència no concedeix drets sobre marques de tercers.

Fonts: [text oficial de PolyForm](https://polyformproject.org/licenses/noncommercial/1.0.0)
i [fitxa SPDX](https://spdx.org/licenses/PolyForm-Noncommercial-1.0.0.html).

## Context per continuar

- [Arquitectura](docs/architecture.md)
- [Disseny i verificació de la interfície](docs/design.md)
- [Estat i punts pendents](docs/status.md)
- [Instruccions de treball](AGENTS.md)
