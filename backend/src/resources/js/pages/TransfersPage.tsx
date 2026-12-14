import { useCallback, useEffect, useState } from 'react';
import { FinanceLayout, Notice } from '../components/FinanceLayout';
import { financeError, financeService, money } from '../services/finance';
import { pocketService } from '../services/pockets';
import type { PocketWithBalance } from '../types/pocket';

export function TransfersPage() {
    const [pockets, setPockets] = useState<PocketWithBalance[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [from, setFrom] = useState(''); const [to, setTo] = useState('');
    const [amount, setAmount] = useState(''); const [description, setDescription] = useState('');
    const [date, setDate] = useState(() => new Date().toLocaleDateString('en-CA'));
    const load = useCallback(async () => {
        setLoading(true);
        try { setPockets((await pocketService.getBalances()).data); setError(null); }
        catch (cause: unknown) { setError(financeError(cause, 'No fue posible cargar los bolsillos.')); }
        finally { setLoading(false); }
    }, []);
    useEffect(() => { void load(); }, [load]);
    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault(); setError(null); setSuccess(null);
        if (from === to) { setError('Selecciona dos bolsillos diferentes.'); return; }
        setSaving(true);
        try {
            await financeService.transfer({ from_pocket_id: Number(from), to_pocket_id: Number(to), amount, description: description.trim() || null, occurred_at: `${date}T12:00:00` });
            setAmount(''); setDescription(''); setSuccess('Transferencia registrada correctamente.'); await load();
        } catch (cause: unknown) { setError(financeError(cause, 'No fue posible realizar la transferencia.')); }
        finally { setSaving(false); }
    }
    const active = pockets.filter(p => p.is_active);
    return <FinanceLayout title="Transferencias" eyebrow="Entre bolsillos" description="Mueve fondos de un bolsillo a otro sin cambiar tu saldo consolidado.">
        <section className="surface-raised p-6 sm:p-8"><h2 className="text-2xl font-semibold">Nueva transferencia</h2>
            {loading ? <p role="status" className="mt-4 text-[var(--text-secondary)]">Cargando bolsillos…</p> : active.length < 2 ? <Notice kind="error">Necesitas al menos dos bolsillos activos para transferir.</Notice> : null}
            <form onSubmit={event => void submit(event)} className="mt-6 grid gap-5 sm:grid-cols-2" aria-busy={saving}>
                <div><label className="field-label" htmlFor="transfer-from">Desde</label><select id="transfer-from" className="field-control" required value={from} onChange={e => setFrom(e.target.value)}><option value="">Selecciona origen</option>{active.map(p => <option key={p.id} value={p.id}>{p.name} · {money(p.balance)}</option>)}</select></div>
                <div><label className="field-label" htmlFor="transfer-to">Hacia</label><select id="transfer-to" className="field-control" required value={to} onChange={e => setTo(e.target.value)}><option value="">Selecciona destino</option>{active.filter(p => String(p.id) !== from).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
                <div><label className="field-label" htmlFor="transfer-amount">Monto (GTQ)</label><input id="transfer-amount" className="field-control" type="number" min="0.01" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} /></div>
                <div><label className="field-label" htmlFor="transfer-date">Fecha</label><input id="transfer-date" className="field-control" type="date" required value={date} onChange={e => setDate(e.target.value)} /></div>
                <div className="sm:col-span-2"><label className="field-label" htmlFor="transfer-description">Descripción (opcional)</label><input id="transfer-description" className="field-control" maxLength={500} value={description} onChange={e => setDescription(e.target.value)} /></div>
                <button className="button button-primary sm:w-fit" disabled={saving || loading || active.length < 2}>{saving ? 'Transfiriendo…' : 'Transferir fondos'}</button>
            </form>
        </section>
        {error && <Notice kind="error">{error} <button type="button" className="underline" onClick={() => void load()}>Recargar bolsillos</button></Notice>}{success && <Notice kind="success">{success}</Notice>}
    </FinanceLayout>;
}
