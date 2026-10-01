# Arquitectura de Brevo MiniApp

Proposta presentada i acceptada el 2026-10-01. Encara pendent de validar
amb les respostes reals dels dos comptes.

## Producte i interfície

Una pantalla principal amb dues targetes, una per compte. Cada targeta
mostra nom, enviaments d'avui, règim de quota, saldo disponible i barra
de consum quan se'n conegui una referència vàlida.

El desplegable mostra estadístiques amb selector Avui / Últims 7 dies
i un gràfic dels sis dies anteriors més avui, marcat com a dia en curs.
El gràfic serà SVG amb selecció de mètrica, lectura tàctil i alternativa
accessible en text.

Les indicacions de disseny d'en Jordi estan pendents: cal demanar-les
abans de crear wireframes o implementar la interfície.

## Stack i límits

- Frontend: React, TypeScript, Vite i CSS propi.
- Backend: Node.js 24 LTS, Fastify i TypeScript.
- Contractes públics compartits; el paquet compartit no conté secrets.
- Un origen HTTPS per a frontend i API.
- Memòria cau inicial de 60 segons al backend, separada per compte i
  consulta, amb data d'actualització i tractament d'errors parcials.
- Actualització en reprendre l'app; evita consultes periòdiques quan
  està oculta. Les consultes simultànies es reutilitzaran al servidor.
- Inicialment sense base de dades: Brevo proporciona l'històric consultat.
- Accés privat amb hash de contrasenya, sessió segura i límit d'intents.
- PWA amb manifest standalone, icones 192/512, apple-touch-icon,
  espais segurs i service worker només per a recursos estàtics.
- Respostes autenticades excloses de memòria cau persistent al navegador.

## Fonts Brevo verificades en documentació

Base: `https://api.brevo.com`.

| Endpoint | Ús previst | Documentació |
| --- | --- | --- |
| `GET /v3/account` | Plans i crèdits | https://developers.brevo.com/reference/get-account |
| `GET /v3/smtp/statistics/reports` | Estadístiques transaccionals diàries | https://developers.brevo.com/reference/get-smtp-report |
| `GET /v3/smtp/statistics/aggregatedReport` | Totals d'un període | https://developers.brevo.com/reference/get-aggregated-smtp-report |

Els informes SMTP són transaccionals. No permeten assumir que s'ha
comptabilitzat tot el consum d'un compte que també envia campanyes.
La documentació dels complements indica que els crèdits prepagament
substitueixen els 300 enviaments gratuïts diaris en Free. Cal comprovar
el règim efectiu de cada compte; no assumir una suma de saldos.

Font: https://help.brevo.com/hc/en-us/articles/4409354969746-Customize-your-plan-with-add-ons

## Validació obligatòria abans dels càlculs

1. Consultar els dos comptes, només amb peticions de lectura.
2. Interpretar `plan`, `credits`, `creditsType` i `planVerticals` segons
   les respostes reals i la documentació; no exposar la resposta completa.
3. Distingir quota del pla, consum d'avui i saldo disponible.
4. Comprovar si cada compte utilitza SMTP, campanyes o tots dos canals.
5. Validar `requests` abans d'etiquetar-lo com a enviaments o emprar-lo
   com a denominador del percentatge d'entrega.
6. Comprovar el fus horari dels informes i el reinici efectiu de la quota.
7. Contrastar els resultats amb la informació mostrada al compte Brevo.

Cada dada pública indicarà període, origen i actualització. Una mètrica
absent o amb significat no verificat és desconeguda, no zero.

## Mètriques i límits semàntics

Els informes documentats inclouen `requests`, `delivered`, `opens`,
`uniqueOpens`, `clicks`, `uniqueClicks`, `hardBounces`, `softBounces`,
`blocked`, `spamReports`, `invalid` i `unsubscribed`.

Es podrà mostrar la suma de hard i soft bounces com a rebots reportats,
sense afirmar que representa persones úniques. Els percentatges
requereixen denominadors validats; si el denominador és zero, el
percentatge serà no aplicable.

Els totals únics de set dies s'obtindran de l'informe agregat del període,
no sumant valors únics diaris. Un dia absent no es convertirà en zero
abans de comprovar el comportament real de l'API.

No s'ha acreditat que els informes agregats exposin els destinataris
rastrejables o l'estimació exacta d'obertures de la interfície Brevo.
`uniqueOpens` no és suficient per reproduir aquesta estimació. Si no es
pot obtenir, la interfície ho indicarà i mostrarà les mètriques disponibles
amb el nom correcte.

Font: https://help.brevo.com/hc/en-us/articles/208858829-Review-your-transactional-email-reports

## Desplegament proposat

Un servei Node en Docker Compose connectat a la xarxa externa `web`.
Serveix els arxius compilats de Vite i l'API. Caddy fa de proxy; l'entrada
pública reutilitza el Cloudflare Tunnel existent. No cal instal·lar Node
directament al sistema host.

Carpeta prevista: `/opt/docker/projects/brevo-miniapp/`, amb checkout a
`src/` i secrets de producció fora de `src/`. El domini públic encara
no està decidit. Les versions de runtime i dependències s'han de fixar
durant la implementació i mantenir-les amb suport de seguretat.

## Verificació prevista

Proves de càlculs i casos desconeguts, aïllament de secrets, errors parcials,
comportament mòbil amb WebKit i instal·lació standalone en iPhone real.
La comprovació de la PWA ha d'incloure desconnexió, represa i actualització
del service worker.
