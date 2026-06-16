import { Link, useLocation } from 'react-router-dom';
import {
  Navbar as HNavbar,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
} from '@heroui/react';

const enlaces = [
  { href: '/', etiqueta: 'Inicio' },
  { href: '/presupuestos', etiqueta: 'Presupuestos' },
  { href: '/presupuestos/nuevo', etiqueta: 'Nuevo' },
  { href: '/coeficientes', etiqueta: 'Coeficientes' },
  { href: '/admin', etiqueta: 'Admin' },
];

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <HNavbar isBordered maxWidth="xl">
      <NavbarBrand>
        <Link to="/" className="font-bold text-inherit text-lg">
          MoldCost
        </Link>
      </NavbarBrand>
      <NavbarContent className="hidden sm:flex gap-4" justify="center">
        {enlaces.map(({ href, etiqueta }) => (
          <NavbarItem key={href} isActive={pathname === href}>
            <Link
              to={href}
              className={pathname === href ? 'text-primary font-semibold' : 'text-foreground'}
            >
              {etiqueta}
            </Link>
          </NavbarItem>
        ))}
      </NavbarContent>
    </HNavbar>
  );
}
