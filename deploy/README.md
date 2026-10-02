# Desplegament a macmini

Publicat el 2026-10-01 a [brevo.jordi-lab.com](https://brevo.jordi-lab.com).
Contenidor `brevo_miniapp`, Docker Compose v5.5.1, xarxa externa `web`,
Caddy i Cloudflare Tunnel existents. No s'ha creat repositori GitHub;
s'ha desplegat una instantània identificada de l'arbre local de treball.

Actualització del 2026-10-01: versió activa `20261001t204904z-47f36fd8`,
amb login simplificat, colors i icones actualitzats, `LICENSE` i `NOTICE`.
Versió anterior `20261001t162550z-6f00aa98` conservada amb la seva imatge,
enllaç i còpia de `compose.env`. No s'han modificat claus, contrasenya,
Caddy, DNS ni altres serveis. El reinici revoca les sessions existents.

## Fitxers i seguretat

```text
/opt/docker/projects/brevo-miniapp/
  releases/<identificador>/  Codi i configuració versionable, sense secrets
  src -> releases/<id>      Enllaç a la versió activa
  private/                 Directori 0700, usuari jordi (uid 1000)
    accounts.env           Claus Brevo, 0600
    auth.env               Hash scrypt i secret de sessió, 0600
    runtime.env            Origen, GMT+2 i noms dels comptes, 0600
    compose.env            BREVO_PRIVATE_DIR i BREVO_RELEASE, 0600
  caddy/site.conf           Vhost importat pel Caddy existent
  release.json             Metadades de l'última instantània transferida
  release.tgz              Última instantània, sense secrets
```

`Dockerfile` compila React i API amb Node 24 Bookworm Slim fixat per
digest. Runtime només amb dependències de producció i artefactes
compilats; Node verificat 24.21.0. No copia ni rep secrets durant el build.
`compose.yaml` munta fitxers privats en només lectura sota `/run/secrets`.
Usuari 1000, filesystem readonly, sense capabilities, no-new-privileges,
384 MiB, 1 CPU, 100 processos, tmpfs limitat i logs amb rotació.
Cap port exposat al host; Caddy accedeix a `brevo_miniapp:3000` per `web`.

Cloudflare termina HTTPS; el túnel existent arriba a Caddy per HTTP
intern. El vhost és `http://brevo.jordi-lab.com`, mentre `PUBLIC_ORIGIN`
és l'origen públic HTTPS. Cookies de producció Secure, HttpOnly,
SameSite Strict, CSP i capçaleres de seguretat. API i HTML `no-store`.
El service worker només precacheja estàtics i mai respostes autenticades.

No afegir regles Cloudflare «Cache Everything» per a `/api/` o HTML.
No executar `docker inspect` complet, `env`, lectura dels fitxers privats
o `docker compose config` sense `--quiet` en canals de logs compartits.

## Comprovar la versió activa

Al servidor, dins del projecte:

```bash
cd /opt/docker/projects/brevo-miniapp
readlink src
docker compose --env-file private/compose.env -f src/deploy/compose.yaml ps
docker inspect --format '{{.State.Health.Status}}' brevo_miniapp
```

Des del Mac, verificació pública sense credencials:

```bash
curl --fail https://brevo.jordi-lab.com/api/health
PLAYWRIGHT_MODULE_PATH=/Users/jordi/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs \
CHROME_EXECUTABLE='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
node scripts/check-deployed.mjs
```

La prova pública comprova sessió configurada, API protegida, manifest,
icones, worker, cache estàtica, offline i represa. No fa login ni consulta
comptes reals. La primera publicació també s'ha comprovat des del
backend amb GET als dos comptes; no s'han enviat emails.

## Preparar i publicar una versió

Requereix una tasca de desplegament aprovada. No hi ha automatització
CI/CD ni desplegament automàtic en fer commit.

1. Executar `npm ci --include=optional`, `npm run check`, `npm run test:ui`
   i `npm run test:pwa` (les dues últimes amb el navegador configurat).
2. Executar `npm run package:release`. Crea `test-results/deploy/release.tgz`,
   metadades amb hash SHA-256 i un `compose.env` sense secrets. El tag
   té data i prefix de hash; les metadades indiquen si inclou canvis
   no commitats. No copia `.git`, `sources/`, node_modules ni secrets.
3. Transferir l'arxiu i metadades a `macmini`, verificar SHA-256 i extreure
   a un directori **nou** `releases/<id>`. Mai extreure sobre una versió
   existent ni copiar configuració privada dins d'una versió.
4. Conservar `private/accounts.env`, `auth.env` i `runtime.env`. Revisar
   `runtime.env` amb `deploy/runtime.env.example` si ha canviat l'esquema.
   Guardar el `private/compose.env` anterior abans de seleccionar el nou
   `BREVO_RELEASE`; només conté ubicació privada i identificador, no claus.
5. Amb el nou identificador i `compose.env`, executar (substituir `<id>`):

```bash
docker compose --env-file private/compose.env -f releases/<id>/deploy/compose.yaml config --quiet
docker compose --env-file private/compose.env -f releases/<id>/deploy/compose.yaml build app
docker compose --env-file private/compose.env -f releases/<id>/deploy/compose.yaml up -d --wait --wait-timeout 90
```

6. Només després d'obtenir `healthy`, apuntar `src` a la nova versió.
   Preservar l'enllaç anterior fins acabar les comprovacions.
7. Si el vhost canvia, conservar-ne còpia, instal·lar només el fitxer propi
   a `caddy/site.conf`, validar Caddy i després recarregar-lo:

```bash
docker exec caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
docker exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
```

El Caddy principal ja importa `/etc/caddy/projects/*/caddy/site.conf`.
No cal modificar-lo, reiniciar Caddy, tocar DNS ni els altres projectes.
8. Repetir la comprovació HTTPS i `scripts/check-deployed.mjs`. En Jordi
   comprova accés personal i les targetes. Cada reinici revoca les sessions
   en memòria; caldrà tornar a entrar amb la mateixa contrasenya.

Aquest recorregut de build, arrencada, validació i publicació està comprovat.
La substitució d'una versió futura i el rollback no s'han simulat com
una fallada de producció. No hi ha garantia de desplegament sense una
breu interrupció: hi ha un sol contenidor.

## Retornar a una versió anterior

No eliminar les versions ni imatges anteriors en publicar. Abans d'actuar,
comprovar l'identificador exacte, la seva carpeta i la imatge amb
`docker image inspect brevo-miniapp:<id-anterior> --format '{{.Id}}'`.
Recuperar el `compose.env` anterior o seleccionar-hi aquell tag; executar
`config --quiet` i `up -d --no-build --wait` amb el Compose d'aquella
versió. Quan sigui saludable, restaurar l'enllaç `src` i, si havia canviat,
el vhost anterior, validant i recarregant Caddy. Repetir la prova HTTPS.
No modificar els secrets per fer rollback ni usar `docker compose down`
o `docker system prune` dels altres serveis. Procediment encara no provat.

## Secrets i manteniment

Els fitxers privats són de `jordi`, mode 0600; el directori és 0700.
La contrasenya personal configurada al Mac s'ha transferit com a hash;
no s'ha llegit ni modificat. Guardar una còpia privada dels fitxers
abans de qualsevol rotació, amb els mateixos permisos, fora del codi.

Per rotar una clau, crear-la a Brevo, substituir només el seu valor al
fitxer privat en un editor segur, recrear el servei amb `up -d
--force-recreate --wait` (un bind mount pot seguir l'inode antic si el
fitxer es reemplaça) i comprovar les dades abans de revocar la clau
anterior. No enviar la clau al xat. El canvi de contrasenya o secret de
sessió exigeix el mateix procediment i revoca totes les sessions.
Rotació no executada en aquesta publicació.

El healthcheck comprova el procés/API, no la disponibilitat de Brevo.
Un estat `unhealthy` no provoca per si sol reinici Docker. `unless-stopped`
reinicia si el procés acaba i després d'un reinici del daemon; no s'ha
reiniciat el servidor per provar-ho. Els errors Brevo són parcials i es
mostren a l'app, amb cache breu i timestamps. No hi ha monitorització
externa ni còpia de seguretat programada d'aquesta app.
