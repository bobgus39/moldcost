import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Navbar as HNavbar,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  NavbarMenu,
  NavbarMenuItem,
  NavbarMenuToggle,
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
  const [menuAbierto, setMenuAbierto] = useState(false);
  const cerrarMenu = () => setMenuAbierto(false);

  return (
    <HNavbar
      isBordered
      maxWidth="xl"
      isMenuOpen={menuAbierto}
      onMenuOpenChange={setMenuAbierto}
      classNames={{ wrapper: 'px-3 sm:px-6' }}
    >
      <NavbarContent className="md:hidden" justify="start">
        <NavbarMenuToggle aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'} />
      </NavbarContent>

      <NavbarBrand>
        <Link to="/" className="font-bold text-inherit text-lg" onClick={cerrarMenu}>
          MoldCost
        </Link>
      </NavbarBrand>

      <NavbarContent className="hidden md:flex gap-4" justify="center">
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

      <NavbarMenu className="pt-6 gap-1">
        {enlaces.map(({ href, etiqueta }) => (
          <NavbarMenuItem key={href} isActive={pathname === href}>
            <Link
              to={href}
              onClick={cerrarMenu}
              className={`w-full block py-2 text-lg ${
                pathname === href ? 'text-primary font-semibold' : 'text-foreground'
              }`}
            >
              {etiqueta}
            </Link>
          </NavbarMenuItem>
        ))}
      </NavbarMenu>
    </HNavbar>
  );
}
