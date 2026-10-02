# Estat del projecte

Actualització: 2026-10-01, Europe/Madrid.

## Publicació i actualització del desplegament

Tasca aprovada amb GPT-6.1 Sol / High. Nova versió activa a producció:
`20261001t204904z-47f36fd8`, amb login simplificat, colors i icones Brevo,
`LICENSE` i `NOTICE`. Contenidor saludable; versió anterior, imatge,
enllaç i configuració de Compose conservats. Secrets, contrasenya,
Caddy, DNS i altres serveis no modificats. Les sessions s'han revocat
pel reinici del procés.

Verificació pública posterior correcta: HTTPS, login simplificat, manifest,
icones i logotips idèntics als fitxers locals, cache exclusivament estàtica,
offline i represa amb Chrome mòbil. API sense sessió `401`; HTML, API i
worker `no-store`. No s'ha iniciat sessió ni consultat dades dels comptes
en aquesta actualització. Safari/iPhone real continua pendent.

Verificació prèvia: `npm run check` correcte (31 proves), proves Chrome
de UI i PWA correctes i `git diff --check` sense errors. Revisió de 76
fitxers publicables i 178 blobs Git, inclosos objectes no referenciats:
cap coincidència amb les dues claus, hash de contrasenya o secret de
sessió, ni amb els patrons de credencials examinats. Arxiu de distribució
amb 73 fitxers revisat, sense secrets ni carpetes privades. És una revisió
dirigida, no una garantia absoluta ni una auditoria externa.

Exclusions reforçades de Git, Docker i empaquetat: `private/`,
`accounts.env`, `auth.env`, `runtime.env` i `compose.env`.

Publicació GitHub encara no realitzada: manca decidir sobre els permisos
de redistribució dels logotips oficials i sobre el correu personal present
al commit inicial. S'ha proposat una marca pròpia mantenint la paleta i
un historial públic nou amb correu privat de GitHub, preservant l'historial
original local. Compte GitHub `jvilagi` verificat. No s'ha creat cap remot,
commit nou ni repositori públic. Guia reutilitzable de configuració
preparada a `installation.md`, amb plantilla buida de claus a
`../deploy/accounts.env.example`: creació de claus segons documentació
oficial, ubicació fora del checkout, permisos, còpia sense sobreescriure,
contrasenya local, arrencada, errors i diferències amb producció. No s'han
modificat fitxers privats ni el servei desplegat per aquesta documentació.
Passos de creació del fitxer comprovats amb fitxers temporals i claus
sintètiques: plantilla buida, permisos `0700`/`0600`, repetició sense
sobreescriure contingut existent, lectura acceptada pel carregador i
exclusions Git correctes. `npm run check` correcte (31 proves), tipus,
compilació i separació de secrets; `git diff --check` sense errors.
Abans de publicar també cal revisar dades personals de la documentació
i els avisos de dependències de tercers.

Les seccions següents recullen les tasques anteriors; les mencions a
canvis exclusivament locals descriuen el seu estat en aquell moment.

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
- Fitxer privat local preparat fora del repositori, amb permisos `0600`.
- Els dos comptes Brevo s'han consultat amb peticions de només lectura.
- Règims confirmats: saldo prepagament al Compte 1 i quota Free diària
  al Compte 2. No s'han sumat components de pla.
- Estadístiques SMTP d'avui i dels set dies naturals consultades amb dates
  explícites; no hi havia campanyes enviades al mateix període.
- Saldos i consum contrastats manualment amb la interfície de Brevo;
  tots dos comptes mostren GMT+2.
- Reinici de la quota diària confirmat a les 00:00 GMT+2.
- Al Compte 1 s'ha observat la correspondència exacta d'un crèdit
  prepagament menys per cada enviament nou.
- En Jordi accepta mantenir el prepagament al Compte 1 fins que s'esgoti;
  després espera tornar als 300 enviaments gratuïts diaris. L'app haurà
  de confirmar la transició a través del règim retornat per l'API.
- Al Compte 2 s'ha confirmat que no hi ha crèdits de pagament; els 285
  retornats per l'API corresponen al saldo de la quota Free després de
  15 enviaments.
- Resultats i límits documentats a
  [`brevo-api-validation.md`](brevo-api-validation.md).
- Domini indicat per en Jordi: `https://brevo.jordi-lab.com`, ja muntat
  i ara verificat contra aquesta app.
- Base executable React + TypeScript + Vite i Node.js 24 + Fastify.
- Monorepo npm amb contractes compartits, versions fixades i lockfile.
- Interfície React amb accés privat i comptes; servidor conjunt en mode
  de compilació i proxy local en desenvolupament.
- 31 proves (27 API + 4 presentació), tipus, compilació i separació dels secrets
  verificades amb `npm run check`.
- Arrencada local de desenvolupament comprovada al port 5174, que evita
  el túnel SSH existent al 5173; servidor compilat comprovat amb Chrome.
- Instal·lació inicial sense vulnerabilitats conegudes segons npm audit.
- Backend privat: hash scrypt, cookies de sessió protegides, validació
  d'origen, límit d'intents, caducitat, rotació i logout.
- Comanda `npm run setup:auth` per definir la contrasenya sense eco al
  terminal, en un fitxer privat fora del repositori i sense sobreescriure'l.
- Carregador de secrets privat amb validació d'ubicació i permisos.
- Lectura GET de quota i SMTP avui/set dies; comprovació de campanyes
  de màrqueting per separat, sense barrejar-les amb SMTP.
- Cache de 60 segons, peticions simultànies reutilitzades i errors
  independents per compte/font. Dades antigues fins a 15 minuts i
  indicació explícita de valors no disponibles, mai zeros inventats.
- Recorregut complet autenticat verificat amb els dos comptes reals a
  les 13:56 GMT+2: Compte 1, 150 sol·licituds i 4.612 crèdits;
  Compte 2, 15 sol·licituds i 285 disponibles Free. Sense campanyes.
  Les sèries de set dies i la reutilització de cache s'han comprovat.
- En Jordi ha executat `npm run setup:auth`; el carregador valida la
  configuració privada d'accés i les dues claus sense exposar-ne valors.
- Desenvolupament reiniciat: a través de Vite, salut `200`, accés
  `configured: true` i comptes sense sessió `401`, sempre `no-store`.
- En Jordi confirma que el domini creat a Cloudflare per a aquesta app és
  `brevo.jordi-lab.com`; les mencions anteriors a altres dominis eren errades.
- Tasca de disseny aprovada amb GPT-6.1 Sol / High; indicació d'en Jordi:
  utilitzar la paleta de Brevo. Colors verificats als estils oficials.
- Interfície clara mobile-first: accés, resum, dues targetes desplegables,
  estadístiques Avui / Últims 7 dies i gràfic SVG amb lectura tàctil i taula.
- Saldo Free/prepagament separat, dades no disponibles i antigues,
  errors d'accés/xarxa, actualització en reprendre i logout implementats.
- Chrome amb context mòbil tàctil i amplades 320–1280 px verificat amb
  dades sintètiques, sense secrets reals ni emmagatzematge persistent.
  Captures revisades visualment; detalls a [`design.md`](design.md).
- Tasca d'instal·lació PWA i desplegament aprovada amb GPT-6.1 Sol / High.
- Manifest standalone, icones SVG/PNG 192/512, maskable i apple-touch-icon.
- Service worker amb llista tancada d'estàtics i versió per hash; no desa
  API, sessions, contrasenyes ni dades autenticades.
- Prova Chrome de PWA: offline estàtic, API inaccessible sense xarxa,
  represa, logout i activació d'una versió després d'acceptar l'avís.
- Dockerfile multi-stage fixat per digest, Compose, healthcheck i vhost
  Caddy propis. Node de producció verificat: 24.21.0.
- Desplegament real el 2026-10-01 a `macmini` sota
  `/opt/docker/projects/brevo-miniapp/`, xarxa `web`, sense ports publicats.
  Contenidor `brevo_miniapp` saludable, usuari no root, només lectura,
  límits de CPU/memòria i secrets separats amb permisos `0600`.
- Caddy validat i recarregat per afegir només el domini d'aquesta app;
  altres contenidors preservats, sense canvis de DNS o del túnel.
- HTTPS públic verificat: salut `200`, sessió configurada, comptes
  sense sessió `401`, origen aliè `403`, API/HTML/worker `no-store`.
  Cloudflare no serveix aquests recursos privats des de cache.
- Chrome mòbil sobre el domini real: accés, manifest, icones, worker
  actiu, cache només estàtica, offline i represa verificats. Captura
  pública revisada, sense informació privada.
- Lectura real GET des del contenidor a les 18:16 GMT+2: Compte 1,
  153 sol·licituds SMTP i 4.609 crèdits prepagament; Compte 2, 15
  sol·licituds i 285 disponibles Free. Les cinc fonts de cada compte
  disponibles, set dates i zero campanyes al període consultat.
- Versions empaquetades amb data i hash de l'arxiu; no inclouen secrets,
  `.git`, `sources/`, dependències locals ni resultats de proves.
  Git encara té només el commit inicial; no s'ha creat cap repositori remot.

## Llicència i publicació

En Jordi ha escollit PolyForm Noncommercial 1.0.0 i ha aprovat aplicar-la
amb GPT-6.1 Sol / Medium. El text oficial sense modificacions és a
`../LICENSE`; `../NOTICE` inclou `Required Notice: Copyright © 2026 Jordi Vilà`.
Autor i identificador SPDX declarats als quatre paquets npm i llicència
alineada al lockfile. El README explica usos permesos, excepcions per a
organitzacions, atribució i autorització comercial separada. No s'ha
afegit una obligació de crèdit visible a la interfície ni una prohibició
general d'ús empresarial que contradigui la llicència estàndard.

Els futurs arxius de distribució i la imatge Docker inclouran `LICENSE`
i `NOTICE`. Aquest canvi és local: no s'ha redesplegat l'aplicació,
creat cap commit ni publicat cap repositori GitHub. La preparació per
a publicació pública, inclosa la revisió de secrets, dades personals,
configuració específica i llicències de tercers, continua pendent.

Verificació d'aquesta tasca: `LICENSE` idèntic byte a byte al text oficial
del repositori PolyForm; autoria i llicència coherents als paquets i al
lockfile; `npm run check` correcte (31 proves, tipus, compilació i
separació de secrets). Arxiu local generat amb `npm run package:release`
i contingut íntegre de `LICENSE` i `NOTICE` comprovat. No s'ha reconstruït
la imatge Docker ni fet cap operació al servidor.

## Simplificació local del login

Tasca aprovada amb GPT-6.1 Sol / Medium. Retirat tot el bloc de
presentació indicat per en Jordi (eslògan, titular, descripció i tres
etiquetes). Formulari d'accés centrat en una sola columna i títol
principal accessible; autenticació, marca, seguretat i controls PWA
preservats. Eliminats els estils que només utilitzava el bloc retirat.

`npm run check` correcte (31 proves, tipus, compilació i separació de
secrets). Prova Chrome amb dades sintètiques correcta: login sense
textos retirats, centrat i sense desbordament a 320–1280 px, inclosos
760 i 761 px; accés incorrecte/correcte, caducitat i logout preservats.
Captures mòbil i escriptori revisades. Safari/iPhone real no verificat.
Canvi exclusivament local: el domini públic encara conserva la versió
anterior. No s'ha fet cap desplegament, commit ni publicació a GitHub.

## Actualització local de colors i icones

Tasca aprovada amb GPT-6.1 Sol / High. Referència: tres captures de Brevo
facilitades per en Jordi, sense copiar-ne dades de compte. Tokens de
colors contrastats amb els recursos públics de `app.brevo.com`: blanc,
verd de l'aplicació, menta, violeta, carbó i colors de gràfic per mètrica.
Logotip «Brevo» i B circular obtinguts del web oficial i desats com a
SVG locals. Icona PWA adaptada amb distintiu «M» de MiniApp, PNG
regenerats i nous recursos inclosos a la cache només estàtica.

Icones de controls i mètriques pròpies de traç fi, no còpies d'una
biblioteca de Brevo. Login simplificat preservat, cap canvi de dades,
càlculs de quotes ni autenticació. Origen i exclusió dels recursos de
marca de la llicència pròpia documentats a `NOTICE` i
`apps/web/public/brand/README.md`; abans de publicar o redistribuir cal
verificar les condicions de marca o substituir els recursos.

Canvi local, sense desplegament, commit ni publicació a GitHub.
Verificat amb `npm run check` (31 proves, tipus, compilació i separació
de secrets), Chrome entre 320 i 1280 px, colors de les quatre mètriques,
contrastos seleccionats de text i gràfic, accés i errors. Prova PWA
correcta: manifest i dimensions de PNG, logotips precachejats, offline,
API mai cachejada, logout i actualització controlada. Captures finals
de login, tauler, desplegable i icona revisades. Safari/iPhone real pendent.

## Pendent

- Registrar la carpeta com a projecte local de Codex. Els instruments
  disponibles en aquest xat no permeten afegir directament un projecte local.
- Comprovar el retorn efectiu del Compte 1 al règim Free quan s'esgotin
  els crèdits prepagament; la discrepància sobre el consum actual ja està
  resolta.
- Revisió visual d'en Jordi i prova d'accés amb la seva contrasenya al
  domini públic. La contrasenya no és coneguda per l'assistent.
- Verificar Safari/iPhone real. El WebKit del runtime no suporta macOS 13
  en aquest ordinador; la instal·lació no s'ha pogut completar.
- Afegir la PWA a la pantalla d'inici de l'iPhone d'en Jordi i provar-la
  en mode standalone, incloent represa i falta de connexió.
- Preparar la publicació pública proposada per en Jordi i després crear
  el repositori GitHub propi; el nom proposat és `brevo-miniapp`.
  Encara no està creat ni connectat. Aplicar la llicència no substitueix
  la revisió prèvia ni l'autorització per publicar.
- Provar un retorn a una versió anterior en un desplegament futur;
  procediment documentat, sense simulació de fallada de producció.

## Límits de la verificació

Els comptes s'han consultat amb autenticació exclusivament mitjançant
peticions `GET`. No s'han enviat correus ni modificat recursos Brevo.
No s'han desat respostes completes ni dades identificatives al repositori.
S'ha creat el servei propi i el seu vhost Caddy; no s'han canviat serveis
aliens, DNS o configuració del túnel. La prova pública és sense sessió;
la lectura real s'ha fet al backend del contenidor. L'accés amb la
contrasenya personal i la instal·lació física en iPhone són pendents.

## Continuació

En cada tasca nova cal recomanar model i esforç i esperar l'OK d'en Jordi.
L'OK per inicialitzar aquest repositori no substitueix l'OK per començar
el disseny o una altra tasca. L'auditoria inicial de comptes ja està feta;
les credencials locals estan configurades fora del repositori.
L'accés privat i la integració de lectura s'han implementat en una tasca
aprovada i la contrasenya personal ja està configurada. El disseny també
s'ha aprovat i implementat amb la paleta de Brevo. En una tasca nova cal
recomanar model/esforç i esperar l'OK. El domini confirmat és
`brevo.jordi-lab.com`, ja connectat amb l'app i verificat per HTTPS.
PWA i desplegament s'han implementat en la tasca aprovada. Cal provar
manualment accés i instal·lació a l'iPhone. No cal tornar a configurar
la contrasenya ni les claus per utilitzar el desplegament actual.
