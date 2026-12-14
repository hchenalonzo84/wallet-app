import { useCallback, useEffect, useRef, useState } from 'react';
import { FinanceLayout, Notice } from '../components/FinanceLayout';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { financeError, financeService, money } from '../services/finance';
import type { RecurringInput, RecurringPayment } from '../services/finance';
import { pocketService } from '../services/pockets';
import type { PocketWithBalance } from '../types/pocket';

const initial = (): RecurringInput => ({ pocket_id: 0, name: '', description: null, amount: '', starts_on: new Date().toLocaleDateString('en-CA'), ends_on: null });
const dateOnly = (value: string | null): string => value?.slice(0, 10) ?? '';

export function RecurringPaymentsPage() {
    const [rows, setRows] = useState<RecurringPayment[]>([]);
    const [pockets, setPockets] = useState<PocketWithBalance[]>([]);
    const [form, setForm] = useState<RecurringInput>(initial);
    const [editing, setEditing] = useState<number | null>(null);
    const [confirming, setConfirming] = useState<RecurringPayment | null>(null);
    const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null); const [success, setSuccess] = useState<string | null>(null);
    const dialogTrigger = useRef<HTMLButtonElement | null>(null);
    const load = useCallback(async () => {
        setLoading(true);
        try { const [payments, balances] = await Promise.all([financeService.recurring(), pocketService.getBalances()]); setRows(payments); setPockets(balances.data); setError(null); }
        catch (cause: unknown) { setError(financeError(cause, 'No fue posible cargar los pagos recurrentes.')); }
        finally { setLoading(false); }
    }, []);
    useEffect(() => { void load(); }, [load]);
    function edit(row: RecurringPayment) {
        setEditing(row.id); setForm({ pocket_id: row.pocket_id, name: row.name, description: row.description, amount: row.amount, starts_on: dateOnly(row.starts_on), ends_on: dateOnly(row.ends_on) || null });
        document.getElementById('recurring-form')?.scrollIntoView({ behavior: 'smooth' });
    }
    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault(); setSaving(true); setError(null); setSuccess(null);
        try {
            if (editing === null) await financeService.createRecurring(form);
            else {
                const original = rows.find(row => row.id === editing);
                const payload: Partial<RecurringInput> = { ...form };
                if (original?.pocket_id === form.pocket_id) delete payload.pocket_id;
                await financeService.updateRecurring(editing, payload);
            }
            setEditing(null); setForm(initial()); setSuccess('Pago recurrente guardado correctamente.'); await load();
        } catch (cause: unknown) { setError(financeError(cause, 'No fue posible guardar el pago recurrente.')); }
        finally { setSaving(false); }
    }
    async function deactivate() {
        if (!confirming) return;
        setSaving(true); setError(null);
        try { const id = confirming.id; await financeService.deactivateRecurring(id); setConfirming(null); setSuccess('Pago recurrente desactivado. El historial se conserva.'); await load(); requestAnimationFrame(() => document.getElementById(`recurring-${id}`)?.focus()); }
        catch (cause: unknown) { setError(financeError(cause, 'No fue posible desactivar el pago recurrente.')); }
        finally { setSaving(false); }
    }
    return <FinanceLayout title="Pagos recurrentes" eyebrow="Automatización" description="Configura pagos periódicos desde un bolsillo. Cada cobro registrado aparecerá en tus movimientos.">
        <section id="recurring-form" className="surface-raised p-6 sm:p-8"><h2 className="text-2xl font-semibold">{editing === null ? 'Nuevo pago recurrente' : 'Editar pago recurrente'}</h2>
            <form onSubmit={event => void submit(event)} className="mt-6 grid gap-5 sm:grid-cols-2" aria-busy={saving}>
                <div><label className="field-label" htmlFor="recurring-name">Nombre</label><input id="recurring-name" className="field-control" maxLength={100} required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div><label className="field-label" htmlFor="recurring-pocket">Bolsillo</label><select id="recurring-pocket" className="field-control" required value={form.pocket_id || ''} onChange={e => setForm({ ...form, pocket_id: Number(e.target.value) })}><option value="">Selecciona un bolsillo</option>{pockets.filter(p => p.is_active || (editing !== null && p.id === form.pocket_id)).map(p => <option key={p.id} value={p.id}>{p.name}{p.is_active ? '' : ' (inactivo)'}</option>)}</select></div>
                <div><label className="field-label" htmlFor="recurring-amount">Monto (GTQ)</label><input id="recurring-amount" className="field-control" type="number" min="0.01" step="0.01" required value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></div>
                <div><label className="field-label" htmlFor="recurring-start">Fecha inicial</label><input id="recurring-start" className="field-control" type="date" required value={form.starts_on} onChange={e => setForm({ ...form, starts_on: e.target.value })} /></div>
                <div><label className="field-label" htmlFor="recurring-end">Fecha final (opcional)</label><input id="recurring-end" className="field-control" type="date" min={form.starts_on} value={form.ends_on ?? ''} onChange={e => setForm({ ...form, ends_on: e.target.value || null })} /></div>
                <div><label className="field-label" htmlFor="recurring-description">Descripción (opcional)</label><input id="recurring-description" className="field-control" maxLength={500} value={form.description ?? ''} onChange={e => setForm({ ...form, description: e.target.value || null })} /></div>
                <div className="flex flex-wrap gap-3 sm:col-span-2"><button className="button button-primary" disabled={saving || loading || pockets.every(p => !p.is_active)}>{saving ? 'Guardando…' : editing === null ? 'Crear pago' : 'Guardar cambios'}</button>{editing !== null && <button type="button" className="button button-secondary" onClick={() => { setEditing(null); setForm(initial()); }}>Cancelar edición</button>}</div>
            </form>
        </section>
        {error && <Notice kind="error">{error} <button type="button" className="underline" onClick={() => void load()}>Reintentar carga</button></Notice>}{success && <Notice kind="success">{success}</Notice>}
        <section aria-busy={loading} aria-labelledby="recurring-list"><h2 id="recurring-list" className="text-2xl font-semibold">Pagos configurados</h2>
            {loading ? <p role="status" className="mt-4">Cargando pagos…</p> : error !== null && rows.length === 0 ? <p className="surface-raised mt-4 p-6 text-[var(--text-secondary)]">Los pagos no están disponibles. Usa “Reintentar carga”.</p> : rows.length === 0 ? <p className="surface-raised mt-4 p-6 text-[var(--text-secondary)]">Todavía no hay pagos recurrentes.</p> : <div className="surface-raised mt-4 divide-y divide-[var(--border)]">{rows.map(row => <article key={row.id} id={`recurring-${row.id}`} tabIndex={-1} className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6"><div><h3 className="font-semibold">{row.name}</h3><p className="text-sm text-[var(--text-secondary)]">{row.pocket?.name ?? pockets.find(p => p.id === row.pocket_id)?.name ?? 'Bolsillo'} · {row.is_active ? 'Activo' : 'Desactivado'} · Próximo: {row.next_due_on ? dateOnly(row.next_due_on) : 'Sin fecha'}</p>{row.description && <p className="text-sm text-[var(--text-secondary)]">{row.description}</p>}</div><div className="flex flex-wrap items-center gap-3"><strong className="tabular-nums">{money(row.amount)}</strong>{row.is_active && <><button type="button" className="button button-secondary" onClick={() => edit(row)}>Editar</button><button type="button" className="button button-quiet-danger" onClick={event => { dialogTrigger.current = event.currentTarget; setConfirming(row); }}>Desactivar</button></>}</div></article>)}</div>}
        </section>
        <ConfirmDialog open={confirming !== null} title="Desactivar pago recurrente" description={`El pago “${confirming?.name ?? ''}” dejará de generar movimientos futuros. Su historial se conserva.`} confirmLabel="Desactivar" processingLabel="Desactivando…" isProcessing={saving} onConfirm={deactivate} onOpenChange={open => { if (!open) { setConfirming(null); requestAnimationFrame(() => dialogTrigger.current?.focus()); } }} />
    </FinanceLayout>;
}
