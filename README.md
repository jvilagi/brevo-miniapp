# Brevo MiniApp

PWA de consulta de dos comptes Brevo des d'una única pantalla, pensada
especialment per a iPhone. Les targetes desplegables mostraran consum,
saldo, estadístiques i evolució diària dels últims set dies.

## Estat

Projecte en inicialització: arquitectura definida i entorn del servidor
comprovat. Encara no hi ha una aplicació executable, dependències,
scripts de desenvolupament, proves ni desplegament de Brevo MiniApp.

Les respostes reals dels dos comptes, els càlculs de crèdits i les
indicacions de disseny estan pendents. No calen API keys per preparar
el repositori; sí per verificar els comptes i implementar la integració.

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

Els directoris d'aplicació contenen de moment només una descripció del
seu propòsit; el codi s'afegirà en les tasques següents.

## Desenvolupament

Runtime previst: Node.js 24 LTS, indicat a `.node-version`.
Les dependències i les comandes de desenvolupament es concretaran quan
s'inicialitzin les aplicacions. Les API keys s'utilitzaran únicament al
backend; no s'inclouran en el frontend ni en variables `VITE_*`.

## Secrets

`.env.example` és una plantilla buida i versionable. Els valors reals
es guardaran fora del repositori i s'injectaran al backend en executar-lo.
No enganxis claus al xat ni les desis en captures, logs o informes públics.
`.gitignore` i `.dockerignore` exclouen els fitxers de secrets habituals.

## Desplegament previst

Servidor `macmini`, amb Docker Compose i xarxa externa `web`. El
contenidor de l'app servirà interfície i API; el Caddy existent i
Cloudflare Tunnel gestionaran l'entrada pública.

Ubicació prevista al servidor: `/opt/docker/projects/brevo-miniapp/`.
El checkout de codi i el fitxer de secrets de producció seran separats.
El subdomini, el repositori GitHub i el procediment concret de desplegament
encara estan pendents. No s'ha modificat el servidor per a aquesta app.

## Manteniment previst

El README s'ampliarà amb les comandes reals de proves i desplegament,
la rotació de claus, la gestió de versions i el retorn a una versió
anterior quan aquests procediments estiguin implementats i comprovats.

## Context per continuar

- [Arquitectura](docs/architecture.md)
- [Estat i punts pendents](docs/status.md)
- [Instruccions de treball](AGENTS.md)
