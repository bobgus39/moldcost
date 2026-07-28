import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Inicio from './pages/Inicio';
import NuevoPresupuesto from './pages/NuevoPresupuesto';
import ListaPresupuestos from './pages/ListaPresupuestos';
import DetallePresupuesto from './pages/DetallePresupuesto';
import Coeficientes from './pages/Coeficientes';
import Administracion from './pages/Administracion';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col overflow-x-hidden">
      <Navbar />
      <main className="flex-1 w-full container mx-auto px-3 sm:px-4 lg:px-6 py-6 sm:py-8 max-w-5xl">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/presupuestos" element={<ListaPresupuestos />} />
          <Route path="/presupuestos/nuevo" element={<NuevoPresupuesto />} />
          <Route path="/presupuestos/:id" element={<DetallePresupuesto />} />
          <Route path="/coeficientes" element={<Coeficientes />} />
          <Route path="/admin" element={<Administracion />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
