# Validació de l'API real de Brevo

Instantània anonimitzada de només lectura, obtinguda el 2026-10-01 cap a
les 10:16 CEST. No conté claus, correus, noms, identificadors ni respostes
completes. Els saldos i les estadístiques són dades canviants i no s'han
de tractar com a valors fixos de configuració.

## Pla i saldo

| | Compte 1 | Compte 2 |
| --- | --- | --- |
| Pla retornat | `payAsYouGo` i `subscription` | `free` |
| Tipus de crèdit | `sendLimit` | `sendLimit` |
| Crèdits retornats | 4.666 prepagament; 0 subscripció | 285 Free |
| Interpretació | saldo prepagament disponible | saldo diari disponible |
| Règim de quota | els prepagaments substitueixen els 300 diaris Free | 300 enviaments diaris Free |

Al Compte 1, `planVerticals` retorna alhora `planType: paid` i `name: Free`.
No s'ha de deduir el règim només d'un d'aquests camps. La combinació de
`payAsYouGo` amb 4.666 crèdits i la documentació de Brevo acredita el saldo
prepagament. L'entrada `subscription` amb zero no s'hi suma.

Al Compte 2, els 285 crèdits retornats coincideixen amb els 300 diaris
menys les 15 sol·licituds transaccionals d'avui. La interfície ha de llegir
el saldo de `/v3/account`; aquesta coincidència valida la semàntica de la
instantània, però no justifica hardcodejar `300 - requests` com a font.

## Contrast amb la interfície de Brevo

En Jordi va comprovar manualment els dos comptes el mateix dia:

- **Compte 1, 12:05:** 104 emails enviats, 4.658 crèdits disponibles i
  GMT+2. Respecte de la consulta API de les 10:16, hi havia 8 enviaments
  més i 8 crèdits menys. Això confirma que `payAsYouGo.credits` és el
  saldo prepagament restant i que cada enviament observat en consumeix un.
- **Compte 2, 12:10:** 15 emails enviats, cap crèdit de pagament i GMT+2.
  Els 285 retornats per `plan[type=free].credits` són, per tant, el saldo
  disponible de la quota Free diària, no crèdits prepagament.

El fus horari configurat queda confirmat com a GMT+2 als dos comptes i en
Jordi confirma que la quota diària es reinicia a les 00:00.

La discrepància inicial sobre l'ordre de consum queda resolta: en Jordi
accepta que els crèdits prepagament substitueixen actualment els 300
gratuïts. Les lectures API mostren 96 `requests` i 4.666 crèdits a les
10:16, i 104 `requests` i 4.658 crèdits a les 12:05, en concordança amb
la documentació oficial.

La decisió és mantenir aquest règim fins a esgotar els crèdits. En Jordi
indica que després el Compte 1 disposarà dels 300 enviaments gratuïts
diaris. Es registra com a règim esperat, pendent de veure la transició
real: l'app haurà de llegir el pla i el saldo de Brevo i adaptar-ne la
presentació, sense inferir un retorn automàtic a Free només perquè el
saldo prepagament sigui zero.

Font oficial del règim prepagament:
https://help.brevo.com/hc/en-us/articles/4409354969746-Customize-your-plan-with-add-ons

## Activitat transaccional observada

Període d'avui: `2026-10-01`. Període de set dies: `2026-09-25` a
`2026-10-01`, ambdós inclosos.

| Mètrica | Compte 1 avui | Compte 1 7 dies | Compte 2 avui | Compte 2 7 dies |
| --- | ---: | ---: | ---: | ---: |
| `requests` | 96 | 1.172 | 15 | 22 |
| `delivered` | 82 | 1.086 | 15 | 22 |
| `blocked` | 14 | 77 | 0 | 0 |
| `hardBounces` | 0 | 7 | 0 | 0 |
| `softBounces` | 0 | 1 | 0 | 0 |

`requests` es mostrarà com a «sol·licituds d'enviament transaccionals».
No equival a entregues ni a persones úniques. Les obertures i els clics
són esdeveniments i poden correspondre a missatges enviats abans del dia
en què es registren; per això no es calcularan percentatges de cohort a
partir d'aquests totals diaris.

No es va trobar cap campanya de màrqueting enviada entre el començament
del període i l'instant de la consulta, en cap dels dos comptes. Això no
demostra que mai no s'utilitzi aquest canal; el backend el continuarà
consultant per separat.

## Comportaments verificats de l'API

- Cal usar dates explícites. A la prova, `days=1` va retornar dues dates i
  `days=7` en va retornar vuit, malgrat que la documentació diu que el
  nombre inclou avui.
- L'informe diari omet dies sense activitat. Les mètriques additives dels
  dies retornats coincideixen amb l'informe agregat del mateix període;
  per a aquestes mètriques es poden completar els buits amb zero.
- No s'han de sumar mètriques úniques diàries. Al Compte 1, la suma dels
  `uniqueOpens` diaris era 506 i l'agregat del període era 518; per a
  `uniqueClicks`, 119 davant de 122.
- Fins i tot per al 2026-10-01, al Compte 1 l'informe diari i l'agregat
  discrepaven: 32 davant de 37 obertures úniques i 5 davant de 6 clics
  únics. El resum de període ha d'emprar sempre l'endpoint agregat.
- Les dates dels informes no inclouen fus horari. La interfície dels dos
  comptes mostra GMT+2 i el reinici diari és a les 00:00 GMT+2.

Fonts oficials:

- Compte i crèdits: https://developers.brevo.com/reference/get-account
- Informes diaris SMTP: https://developers.brevo.com/reference/get-smtp-report
- Informe agregat SMTP: https://developers.brevo.com/reference/get-aggregated-smtp-report

## Verificació de la integració del backend

2026-10-01 a les 13:56 GMT+2, ruta `/api/accounts` amb una sessió
sintètica temporal en memòria. Les claus reals s'han llegit del fitxer
privat; només s'han fet peticions GET. No s'ha creat cap contrasenya
personal ni desat respostes completes.

| | Compte 1 | Compte 2 |
| --- | ---: | ---: |
| Sol·licituds transaccionals d'avui | 150 | 15 |
| Saldo disponible segons `/v3/account` | 4.612 prepagament | 285 Free |
| Dies de la sèrie | 7 | 7 |
| Campanyes retornades pel filtre de dates | 0 | 0 |

Totes les seccions (quota, avui, agregat de set dies, sèrie diària i
campanyes) fresques. Període 2026-09-25–2026-10-01. Una segona lectura
ha reutilitzat les mateixes dades i timestamps, confirmant la cache.
Les dades canvien: aquesta taula és només una instantània de verificació.

Font oficial per a la consulta de campanyes:
https://developers.brevo.com/reference/get-email-campaigns
