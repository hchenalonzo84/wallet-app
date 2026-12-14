import { useCallback, useEffect, useState } from 'react';
import { FinanceLayout, Notice } from '../components/FinanceLayout';
import { Skeleton } from '../components/Skeleton';
import { financeError, financeService, money } from '../services/finance';
import type { Movement } from '../services/finance';
import { pocketService } from '../services/pockets';
import type { PocketWithBalance } from '../types/pocket';

const labels: Record<string, string> = { opening_balance: 'Saldo inicial', deposit: 'Depósito', withdrawal: 'Retiro', adjustment_in: 'Ajuste de entrada', adjustment_out: 'Ajuste de salida', transfer_in: 'Transferencia recibida', transfer_out: 'Transferencia enviada' };
const outflow = new Set(['withdrawal', 'adjustment_out', 'transfer_out']);
const today = (): string => new Date().toLocaleDateString('en-CA');

export function MovementsPage() {
    const [rows, setRows] = useState<Movement[]>([]);
    const [pockets, setPockets] = useState<PocketWithBalance[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [pocketId, setPocketId] = useState('');
    const [type, setType] = useState('deposit');
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState(today);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [movements, balances] = await Promise.all([financeService.movements(), pocketService.getBalances()]);
            setRows(movements);
            setPockets(balances.data);
            setError(null);
        } catch (cause: unknown) { setError(financeError(cause, 'No fue posible cargar los movimientos.')); }
        finally { setLoading(false); }
    }, []);
    useEffect(() => { void load(); }, [load]);

    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault(); setSaving(true); setError(null); setSuccess(null);
        try {
            await financeService.createMovement({ pocket_id: Number(pocketId), type, amount, description: description.trim() || null, occurred_at: `${date}T12:00:00` });
            setAmount(''); setDescription(''); setSuccess('Movimiento registrado correctamente.'); await load();
        } catch (cause: unknown) { setError(financeError(cause, 'No fue posible registrar el movimiento.')); }
        finally { setSaving(false); }
    }

    return <FinanceLayout title="Movimientos" eyebrow="Libro financiero" description="Consulta los registros que explican el saldo de cada bolsillo. Los movimientos registrados no se editan ni eliminan.">
        <section className="surface-raised p-6 sm:p-8" aria-labelledby="new-movement"><h2 id="new-movement" className="text-2xl font-semibold">Registrar movimiento</h2>
            <form onSubmit={event => void submit(event)} className="mt-6 grid gap-5 sm:grid-cols-2">
                <div><label className="field-label" htmlFor="movement-pocket">Bolsillo</label><select id="movement-pocket" className="field-control" required value={pocketId} onChange={e => setPocketId(e.target.value)}><option value="">Selecciona un bolsillo</option>{pockets.filter(p => p.is_active).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div><label className="field-label" htmlFor="movement-type">Tipo</label><select id="movement-type" className="field-control" value={type} onChange={e => setType(e.target.value)}>{['opening_balance', 'deposit', 'withdrawal', 'adjustment_in', 'adjustment_out'].map(key => <option key={key} value={key}>{labels[key]}</option>)}</select></div>
                <div><label className="field-label" htmlFor="movement-amount">Monto (GTQ)</label><input id="movement-amount" className="field-control" type="number" min="0.01" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} /></div>
                <div><label className="field-label" htmlFor="movement-date">Fecha</label><input id="movement-date" className="field-control" type="date" required value={date} onChange={e => setDate(e.target.value)} /></div>
                <div className="sm:col-span-2"><label className="field-label" htmlFor="movement-description">Descripción (opcional)</label><input id="movement-description" className="field-control" maxLength={500} value={description} onChange={e => setDescription(e.target.value)} /></div>
                <button className="button button-primary sm:w-fit" disabled={saving || loading || pockets.every(p => !p.is_active)}>{saving ? 'Guardando…' : 'Registrar movimiento'}</button>
            </form>
        </section>
        {error && <Notice kind="error">{error} <button type="button" className="underline" onClick={() => void load()}>Reintentar carga</button></Notice>}{success && <Notice kind="success">{success}</Notice>}
        <section aria-busy={loading} aria-labelledby="movements-list"><h2 id="movements-list" className="text-2xl font-semibold">Historial</h2>
            {loading ? <div role="status" aria-label="Cargando movimientos" className="surface-raised mt-4 space-y-5 p-6">{[1, 2, 3].map(n => <Skeleton key={n} className="h-12 w-full" />)}</div>
                : error !== null && rows.length === 0 ? <p className="surface-raised mt-4 p-6 text-[var(--text-secondary)]">El historial no está disponible. Usa “Reintentar carga” para volver a consultarlo.</p>
                    : rows.length === 0 ? <p className="surface-raised mt-4 p-6 text-[var(--text-secondary)]">Todavía no hay movimientos registrados.</p>
                    : <div className="surface-raised mt-4 divide-y divide-[var(--border)]">{rows.map(row => <article key={row.id} className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6"><div><h3 className="font-semibold">{labels[row.type] ?? row.type}</h3><p className="text-sm text-[var(--text-secondary)]">{pockets.find(p => p.id === row.pocket_id)?.name ?? 'Bolsillo'} · {new Date(row.occurred_at).toLocaleDateString('es-GT')}</p>{row.description && <p className="mt-1 text-sm text-[var(--text-secondary)]">{row.description}</p>}</div><p className="font-semibold tabular-nums">{outflow.has(row.type) ? '−' : '+'}{money(row.amount)}</p></article>)}</div>}
        </section>
    </FinanceLayout>;
}
