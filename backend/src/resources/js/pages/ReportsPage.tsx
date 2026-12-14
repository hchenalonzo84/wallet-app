import { useEffect, useState } from 'react';
import { FinanceLayout, Notice } from '../components/FinanceLayout';
import { financeError, financeService, money } from '../services/finance';
import type { PeriodReport } from '../services/finance';
import { pocketService } from '../services/pockets';
import type { PocketWithBalance } from '../types/pocket';

export function ReportsPage() {
    const [pockets, setPockets] = useState<PocketWithBalance[]>([]);
    const [report, setReport] = useState<PeriodReport | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [type, setType] = useState('monthly');
    const [year, setYear] = useState(String(new Date().getFullYear()));
    const [month, setMonth] = useState(String(new Date().getMonth() + 1));
    const [quarter, setQuarter] = useState('1'); const [semester, setSemester] = useState('1');
    const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [pocketId, setPocketId] = useState('');
    useEffect(() => { void pocketService.getBalances().then(result => setPockets(result.data)).catch(() => setError('No fue posible cargar los bolsillos para filtrar.')); }, []);
    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault(); setLoading(true); setError(null); setReport(null);
        const params = new URLSearchParams({ type });
        if (type === 'custom') { params.set('from', from); params.set('to', to); }
        else { params.set('year', year); if (type === 'monthly') params.set('month', month); if (type === 'quarterly') params.set('quarter', quarter); if (type === 'semiannual') params.set('semester', semester); }
        if (pocketId) params.set('pocket_id', pocketId);
        try { setReport(await financeService.report(params)); }
        catch (cause: unknown) { setError(financeError(cause, 'No fue posible generar el reporte.')); }
        finally { setLoading(false); }
    }
    return <FinanceLayout title="Reportes" eyebrow="Análisis financiero" description="Consulta entradas, salidas y saldos calculados desde el historial de movimientos.">
        <section className="surface-raised p-6 sm:p-8"><h2 className="text-2xl font-semibold">Elegir período</h2><form onSubmit={event => void submit(event)} className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className="field-label" htmlFor="report-type">Período</label><select id="report-type" className="field-control" value={type} onChange={e => setType(e.target.value)}><option value="monthly">Mensual</option><option value="quarterly">Trimestral</option><option value="semiannual">Semestral</option><option value="annual">Anual</option><option value="custom">Personalizado</option></select></div>
            {type !== 'custom' && <div><label className="field-label" htmlFor="report-year">Año</label><input id="report-year" className="field-control" type="number" min="2000" max="2100" required value={year} onChange={e => setYear(e.target.value)} /></div>}
            {type === 'monthly' && <div><label className="field-label" htmlFor="report-month">Mes</label><select id="report-month" className="field-control" value={month} onChange={e => setMonth(e.target.value)}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Intl.DateTimeFormat('es-GT', { month: 'long' }).format(new Date(2026, i, 1))}</option>)}</select></div>}
            {type === 'quarterly' && <div><label className="field-label" htmlFor="report-quarter">Trimestre</label><select id="report-quarter" className="field-control" value={quarter} onChange={e => setQuarter(e.target.value)}>{[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}</select></div>}
            {type === 'semiannual' && <div><label className="field-label" htmlFor="report-semester">Semestre</label><select id="report-semester" className="field-control" value={semester} onChange={e => setSemester(e.target.value)}>{[1, 2].map(n => <option key={n} value={n}>{n}</option>)}</select></div>}
            {type === 'custom' && <><div><label className="field-label" htmlFor="report-from">Desde</label><input id="report-from" className="field-control" type="date" required value={from} onChange={e => setFrom(e.target.value)} /></div><div><label className="field-label" htmlFor="report-to">Hasta</label><input id="report-to" className="field-control" type="date" min={from} required value={to} onChange={e => setTo(e.target.value)} /></div></>}
            <div><label className="field-label" htmlFor="report-pocket">Bolsillo</label><select id="report-pocket" className="field-control" value={pocketId} onChange={e => setPocketId(e.target.value)}><option value="">Todos</option>{pockets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
            <div className="self-end"><button className="button button-primary w-full" disabled={loading}>{loading ? 'Generando…' : 'Generar reporte'}</button></div>
        </form></section>
        {error && <Notice kind="error">{error}</Notice>}
        {report && <section className="space-y-5" aria-label="Resultado del reporte"><p className="text-sm text-[var(--text-secondary)]">Del {report.period.from} al {report.period.to}</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{([['Saldo inicial', report.summary.opening_balance], ['Entradas', report.summary.entries], ['Salidas', report.summary.exits], ['Saldo final', report.summary.closing_balance]] as const).map(([label, value]) => <article key={label} className="surface-raised p-5"><p className="text-sm text-[var(--text-secondary)]">{label}</p><p className="mt-2 text-xl font-semibold tabular-nums">{money(value)}</p></article>)}</div><h2 className="text-2xl font-semibold">Por bolsillo</h2>{report.pockets.length === 0 ? <p className="surface-raised p-6">No hay bolsillos para este reporte.</p> : <div className="surface-raised divide-y divide-[var(--border)]">{report.pockets.map(item => <article key={item.pocket.id} className="flex flex-wrap justify-between gap-3 p-5"><div><h3 className="font-semibold">{item.pocket.name}</h3><p className="text-sm text-[var(--text-secondary)]">{item.movement_count} movimientos · Entradas {money(item.entries)} · Salidas {money(item.exits)}</p></div><p className="font-semibold tabular-nums">{money(item.closing_balance)}</p></article>)}</div>}</section>}
    </FinanceLayout>;
}
