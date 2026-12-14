import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
} from 'react-router-dom';

import { ProtectedRoute } from '../components/ProtectedRoute';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { PocketsPage } from '../pages/PocketsPage';
import { RegisterPage } from '../pages/RegisterPage';
import { MovementsPage } from '../pages/MovementsPage';
import { TransfersPage } from '../pages/TransfersPage';
import { ReportsPage } from '../pages/ReportsPage';
import { RecurringPaymentsPage } from '../pages/RecurringPaymentsPage';

/**
 * Define las rutas públicas y protegidas de la aplicación web.
 */
export function AppRouter() {
    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="/login"
                    element={<LoginPage />}
                />

                <Route
                    path="/register"
                    element={<RegisterPage />}
                />

                <Route
                    path="/"
                    element={
                        <ProtectedRoute>
                            <HomePage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/pockets"
                    element={
                        <ProtectedRoute>
                            <PocketsPage />
                        </ProtectedRoute>
                    }
                />

                <Route path="/movements" element={<ProtectedRoute><MovementsPage /></ProtectedRoute>} />
                <Route path="/transfers" element={<ProtectedRoute><TransfersPage /></ProtectedRoute>} />
                <Route path="/reports" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
                <Route path="/recurring-payments" element={<ProtectedRoute><RecurringPaymentsPage /></ProtectedRoute>} />

                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />
            </Routes>
        </BrowserRouter>
    );
}
