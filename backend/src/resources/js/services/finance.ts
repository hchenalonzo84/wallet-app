import { httpRequest, HttpError } from './http';

export interface Movement {
    id: number;
    pocket_id: number;
    type: string;
    amount: string;
    description: string | null;
    occurred_at: string;
    transfer_group_id: string | null;
    recurring_payment_id: number | null;
}

export interface MovementInput {
    pocket_id: number;
    type: string;
    amount: string;
    description: string | null;
    occurred_at: string;
}

export interface TransferInput {
    from_pocket_id: number;
    to_pocket_id: number;
    amount: string;
    description: string | null;
    occurred_at: string;
}

export interface PeriodReport {
    period: { type: string; from: string; to: string };
    summary: { opening_balance: string; entries: string; exits: string; net_movement: string; closing_balance: string; movement_count: number };
    pockets: Array<{ pocket: { id: number; name: string; is_active: boolean }; opening_balance: string; entries: string; exits: string; closing_balance: string; movement_count: number }>;
}

export interface RecurringPayment {
    id: number;
    pocket_id: number;
    name: string;
    description: string | null;
    amount: string;
    frequency: string;
    starts_on: string;
    next_due_on: string | null;
    ends_on: string | null;
    is_active: boolean;
    pocket?: { name: string };
}

export interface RecurringInput {
    pocket_id: number;
    name: string;
    description: string | null;
    amount: string;
    starts_on: string;
    ends_on: string | null;
}

async function csrf(): Promise<void> {
    await httpRequest<void>('/sanctum/csrf-cookie');
}

async function mutate<T>(url: string, method: string, body?: object): Promise<T> {
    await csrf();
    return httpRequest<T>(url, { method, ...(body ? { body: JSON.stringify(body) } : {}) });
}

export const financeService = {
    movements: async (): Promise<Movement[]> => (await httpRequest<{ data: Movement[] }>('/api/movements')).data,
    createMovement: (input: MovementInput): Promise<unknown> => mutate('/api/movements', 'POST', input),
    transfer: (input: TransferInput): Promise<unknown> => mutate('/api/transfers', 'POST', input),
    report: async (params: URLSearchParams): Promise<PeriodReport> => {
        const response = await httpRequest<{ data: PeriodReport }>(`/api/reports/period?${params}`);
        return response.data;
    },
    recurring: async (): Promise<RecurringPayment[]> => (await httpRequest<{ data: RecurringPayment[] }>('/api/recurring-payments')).data,
    createRecurring: (input: RecurringInput): Promise<unknown> => mutate('/api/recurring-payments', 'POST', input),
    updateRecurring: (id: number, input: Partial<RecurringInput>): Promise<unknown> => mutate(`/api/recurring-payments/${id}`, 'PATCH', input),
    deactivateRecurring: (id: number): Promise<unknown> => mutate(`/api/recurring-payments/${id}`, 'DELETE'),
};

export function financeError(error: unknown, fallback: string): string {
    if (error instanceof HttpError && typeof error.data === 'object' && error.data !== null) {
        const data = error.data as { message?: unknown; errors?: Record<string, unknown> };
        if (data.errors && typeof data.errors === 'object') {
            for (const messages of Object.values(data.errors)) {
                if (Array.isArray(messages) && typeof messages[0] === 'string') return messages[0];
            }
        }
        if (typeof data.message === 'string') return data.message;
    }
    return fallback;
}

export function money(value: string): string {
    return new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' }).format(Number(value));
}
