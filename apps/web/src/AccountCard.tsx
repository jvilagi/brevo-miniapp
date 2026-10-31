import { useState } from 'react';
import { activeBalance, smtpMetrics, type AccountSnapshot, type DataSection } from '@brevo-miniapp/contracts';
import { Chart } from './Chart';
import { Icon } from './icons';
import { balanceForecastLabel, dateLabel, forecastLabel, metricLabels, number, quotaPresentation, sectionStatus, updatedLabel, zoneLabel } from './presentation';

function Provenance({ section, timezone, locallyStale }: { section: DataSection<unknown>; timezone: string; locallyStale: boolean }) {
  const status = sectionStatus(section, locallyStale);
  return <span className={`provenance ${status ? 'is-warning' : ''}`}>
    {status && <span>{status} · </span>}{section.updatedAt ? `Actualitzat ${updatedLabel(section.updatedAt, timezone)}` : 'Sense actualització'}
  </span>;
}

export function AccountCard({ account, locallyStale }: { account: AccountSnapshot; locallyStale: boolean }) {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState<'today' | 'week'>('today');
  const { quota, smtp, marketing } = account;
  const info = quotaPresentation(quota.data, account.reference?.kind);
  const balance = activeBalance(quota.data, account.reference?.kind);
  const forecastFresh = !locallyStale && quota.status === 'fresh' && (!account.prepaidForecast || account.prepaidForecast.updatedAt === quota.updatedAt);
  const timezone = smtp.period.timezone;
  const projected = account.balanceForecast;
  const projectionFresh = !locallyStale && quota.status === 'fresh' && projected?.updatedAt === quota.updatedAt;
  const selected = period === 'today' ? smtp.today.report : smtp.totals;
  const detailsId = `account-${account.id}-details`;
  const dailyStatus = sectionStatus(smtp.daily, locallyStale);
  return <article className={`account-card account-${account.id} color-${account.appearance?.color ?? (account.id === '2' ? 'purple' : 'green')}`} aria-labelledby={`account-${account.id}-name`}>
    <div className="account-overview">
    <div className="account-heading">
      <div className="account-title"><span className="account-icon"><Icon name={account.appearance?.icon ?? 'mail'}/></span><div>
        <span className="eyebrow">COMPTE BREVO</span><h2 id={`account-${account.id}-name`}>{account.name}</h2>
      </div></div><span className={`plan-badge ${quota.data?.regime === 'unknown' || !quota.data ? 'is-unknown' : ''}`}>{info.badge}</span>
    </div>
    <div className="account-numbers">
      <div className="today-number"><span className="number-label">Sol·licituds avui</span><strong>{number(smtp.today.report.data?.requests)}</strong>
        <span className="number-source">Enviament transaccional</span><Provenance section={smtp.today.report} timezone={timezone} locallyStale={locallyStale}/>
      </div>
      <div className="balance-number"><span className="number-label">{info.title}</span><strong>{number(info.available)}</strong>
        <span className="number-source">{info.source}</span>
        <Provenance section={quota} timezone={timezone} locallyStale={locallyStale}/>
      </div>
    </div>
    {info.fraction !== null && <div className="quota-track" role="meter" aria-label="Saldo Free disponible segons Brevo" aria-valuemin={0} aria-valuemax={300} aria-valuenow={info.available!}>
      <span style={{ width: `${info.fraction * 100}%` }}/>
    </div>}
    {info.fraction === null && <div className="quota-track quota-placeholder" aria-hidden="true"/>}
    <div className="account-note">{info.note}</div>
    <div className="forecast-summary"><span className="number-label">Esgotament estimat</span>
      <strong>{balance.kind === 'prepaid' ? forecastLabel(balance.kind, account.prepaidForecast, timezone, forecastFresh) : balanceForecastLabel(projected, projectionFresh)}</strong>
      <span className="number-source">{balance.kind === 'prepaid' ? 'Orientatiu · segons consum real de crèdits' : projected && projectionFresh && projected.averagePerWeek !== null ?
        `${number(projected.averagePerWeek)} sol·licituds SMTP/setmana · ${number(Math.round(projected.averagePerDay!))}/dia` : 'Sense prou dades fresques per estimar'}</span>
      {balance.kind !== 'prepaid' && <span className="number-source">Orientatiu · només SMTP, no tot el consum</span>}
    </div></div>
    <button type="button" className="expand-button" aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen(!open)}>
      <span>{open ? 'Amaga les estadístiques' : 'Estadístiques i evolució'}</span><Icon name="chevron" className={open ? 'is-open' : ''}/>
    </button>
    {open && <div id={detailsId} className="account-details">
      {balance.kind !== 'prepaid' && projected && <section className="balance-details"><h3>Com es calcula la previsió</h3>
        <p className="helper">Ritme dels 7 dies complets anteriors: {dateLabel(projected.startDate, true)} — {dateLabel(projected.endDate, true)}.
          Projecció condicionada al consum SMTP: no inclou campanyes de màrqueting ni equival necessàriament als crèdits facturats. El saldo continua sent el de Brevo, mai un saldo calculat restant enviaments.</p>
        <p className="helper">{projected.basis === 'monthly' ? `Saldo mensual i reserva prepagament separats.${projected.renewalDate ? ` Renovació indicada per Brevo: ${dateLabel(projected.renewalDate)}; hora exacta no verificada.` : ' Data de renovació no disponible.'}` :
          'Risc orientatiu per a avui, no una data d’esgotament permanent. La quota es renova diàriament; l’hora exacta no està verificada. El ritme pot canviar segons el dia de la setmana.'}</p>
      </section>}
      {quota.data?.regime === 'subscription' && <section className="balance-details" aria-label="Imports retornats per Brevo"><h3>Imports retornats per Brevo</h3>
        <dl className="metric-list"><div><dt>Crèdits prepagament</dt><dd>{number(quota.data.prepaidAvailable)}</dd></div>
          <div><dt>{balance.freePrepaid ? 'Entrada de pla · no s’afegeix al prepagament' : 'Emails del pla'}</dt><dd>{number(quota.data.available)}</dd></div></dl>
        <Provenance section={quota} timezone={timezone} locallyStale={locallyStale}/>
        <p className="helper">Saldos independents, mai sumats. La referència Free identifica el prepagament com a saldo actiu; una entrada «subscription» a l’API no acredita per si sola una quota mensual.</p></section>}
      {account.reference && (account.reference.kind !== 'auto' || account.reference.allowance !== null) && <p className="reference-note">Referència manual: {({ auto: 'automàtic', free: 'Free', prepaid: 'prepagament', subscription: 'subscripció' })[account.reference.kind]}
        {account.reference.allowance !== null && ` · ${number(account.reference.allowance)} emails/crèdits contractats`}{account.reference.renewalDay && ` · renovació dia ${account.reference.renewalDay}`}. No modifica els imports de Brevo.</p>}
      {balance.kind === 'prepaid' && <p className="helper forecast-help">La previsió necessita almenys 7 dies de lectures del saldo, no informes SMTP. Una recàrrega o una interrupció de més de 36 hores reinicia l’observació. No és caducitat ni garantia: el ritme de consum i les compres poden canviar. Els crèdits comprats no caduquen.</p>}
      <section aria-labelledby={`account-${account.id}-stats`}>
        <div className="section-heading"><h3 id={`account-${account.id}-stats`}>Activitat transaccional</h3></div>
        <div className="period-switch" role="group" aria-label={`Període d’estadístiques de ${account.name}`}>
          <button type="button" aria-pressed={period === 'today'} onClick={() => setPeriod('today')}>Avui</button>
          <button type="button" aria-pressed={period === 'week'} onClick={() => setPeriod('week')}>Últims 7 dies</button>
        </div>
        <p className="period-label">{period === 'today' ? `${dateLabel(smtp.period.endDate)} · dia en curs` : `${dateLabel(smtp.period.startDate, true)} — ${dateLabel(smtp.period.endDate, true)}`} · {zoneLabel(timezone)}</p>
        <Provenance section={selected} timezone={timezone} locallyStale={locallyStale}/>
        <dl className="stats-grid">{(['delivered', 'opens', 'clicks', 'blocked'] as const).map((metric) => <div key={metric} className={`metric-${metric}`}>
          <dt><Icon name={metric === 'delivered' ? 'delivered' : metric === 'opens' ? 'eye' : metric === 'clicks' ? 'cursor' : 'ban'}/>{metricLabels[metric]}</dt><dd>{number(selected.data?.[metric])}</dd>
        </div>)}</dl>
        <details className="more-metrics"><summary>Totes les mètriques</summary><dl className="metric-list">{smtpMetrics.map((metric) =>
          <div key={metric} className={`metric-${metric}`}><dt>{metricLabels[metric]}</dt><dd>{number(selected.data?.[metric])}</dd></div>)}</dl></details>
        <p className="helper">Font: informes SMTP de Brevo. Obertures i clics són esdeveniments, no persones. Els valors únics es llegeixen de l’agregat, no se sumen per dies.</p>
      </section>
      <div className="section-divider"/>
      {smtp.daily.data ? <><Provenance section={smtp.daily} timezone={timezone} locallyStale={locallyStale}/><Chart report={smtp.daily.data}/></> :
        <section className="empty-section"><h3>Últims 7 dies</h3><p>{dailyStatus ?? 'No disponible'}. No s’ha pogut obtenir la sèrie diària.</p></section>}
      <div className="marketing-note"><span className="eyebrow">MÀRQUETING · FONT SEPARADA</span>
        <p><strong>{number(marketing.campaigns.data?.count)}</strong> campanyes al filtre de dates dels set dies.</p>
        <Provenance section={marketing.campaigns} timezone={timezone} locallyStale={locallyStale}/>
        <p className="helper">És el nombre de campanyes, no d’emails. No està inclòs en les estadístiques SMTP.</p>
      </div>
      {balance.kind === 'prepaid' && <p className="helper transition-note">Quan s’esgotin els crèdits, es tornarà a comprovar el pla. La quota Free de 300/dia només es mostrarà quan Brevo confirmi el règim.</p>}
    </div>}
  </article>;
}
