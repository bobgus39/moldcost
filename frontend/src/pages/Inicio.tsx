import { Button, Card, CardBody } from '@heroui/react';
import { useNavigate } from 'react-router-dom';

export default function Inicio() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center gap-6 sm:gap-8 py-6 sm:py-12">
      <div className="text-center max-w-2xl">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">
          Presupuestador de Moldes
        </h1>
        <p className="text-gray-600 text-base sm:text-lg">
          Estima el coste de fabricación del molde y el coste por pieza inyectada
          a partir de la geometría, material y parámetros de producción.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 w-full max-w-3xl">
        <Card isPressable onPress={() => navigate('/presupuestos/nuevo')} className="hover:scale-105 transition-transform">
          <CardBody className="text-center py-6 sm:py-8">
            <p className="text-3xl sm:text-4xl mb-2 sm:mb-3">📐</p>
            <p className="font-semibold">Nuevo presupuesto</p>
            <p className="text-sm text-gray-500 mt-1">Introduce los datos de la pieza</p>
          </CardBody>
        </Card>

        <Card isPressable onPress={() => navigate('/presupuestos')} className="hover:scale-105 transition-transform">
          <CardBody className="text-center py-6 sm:py-8">
            <p className="text-3xl sm:text-4xl mb-2 sm:mb-3">📋</p>
            <p className="font-semibold">Mis presupuestos</p>
            <p className="text-sm text-gray-500 mt-1">Consulta estimaciones guardadas</p>
          </CardBody>
        </Card>

        <Card isPressable onPress={() => navigate('/coeficientes')} className="hover:scale-105 transition-transform">
          <CardBody className="text-center py-6 sm:py-8">
            <p className="text-3xl sm:text-4xl mb-2 sm:mb-3">⚙️</p>
            <p className="font-semibold">Coeficientes</p>
            <p className="text-sm text-gray-500 mt-1">Edita tarifas y factores de coste</p>
          </CardBody>
        </Card>
      </div>

      <Button
        color="primary"
        size="lg"
        className="w-full sm:w-auto"
        onPress={() => navigate('/presupuestos/nuevo')}
      >
        Comenzar estimación
      </Button>
    </div>
  );
}
