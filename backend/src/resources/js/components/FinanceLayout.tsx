import type { ReactNode } from 'react';
import { AppHeader } from './AppHeader';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

interface Props { title: string; eyebrow: string; description: string; children: ReactNode }

export function FinanceLayout({ title, eyebrow, description, children }: Props) {
    useDocumentTitle(title);
    return <main className="app-shell"><div className="mx-auto min-h-screen max-w-7xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
        <AppHeader />
        <section id="main-content" tabIndex={-1} className="view-enter py-8 sm:py-10">
            <div className="border-l-4 border-[var(--primary)] pl-4 sm:pl-6">
                <p className="eyebrow">{eyebrow}</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
                <p className="mt-3 max-w-2xl leading-7 text-[var(--text-secondary)]">{description}</p>
            </div>
            <div className="mt-8 space-y-8">{children}</div>
        </section>
    </div></main>;
}

export function Notice({ kind, children }: { kind: 'error' | 'success'; children: ReactNode }) {
    return <p role={kind === 'error' ? 'alert' : 'status'} className={`status-message status-${kind}`}>{children}</p>;
}
