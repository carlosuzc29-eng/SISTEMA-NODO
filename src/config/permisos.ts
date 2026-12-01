import { AreaRow, ProfileRow, RolUsuario } from "@/types/database";

export type ModuloSistema =
  | "dashboard"
  | "ordenes"
  | "crear_ot"
  | "despachos"
  | "clientes"
  | "areas"
  | "reportes"
  | "configuracion";

export interface ModuloInfo {
  id: ModuloSistema;
  label: string;
  descripcion: string;
  rutaBase: string;
}

export const MODULOS_SISTEMA: ModuloInfo[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    descripcion: "Tablero general, KPIs y mapa de flujo",
    rutaBase: "/dashboard",
  },
  {
    id: "ordenes",
    label: "Órdenes de Trabajo",
    descripcion: "Listado, detalle y mockups 3D de OTs",
    rutaBase: "/ordenes",
  },
  {
    id: "crear_ot",
    label: "Crear / Editar OTs",
    descripcion: "Registrar nuevas órdenes y editar especificaciones",
    rutaBase: "/ordenes/nueva",
  },
  {
    id: "despachos",
    label: "Despachos",
    descripcion: "Control de entregas y salidas de planta",
    rutaBase: "/despachos",
  },
  {
    id: "clientes",
    label: "Clientes",
    descripcion: "Directorio de clientes y edición de contactos",
    rutaBase: "/clientes",
  },
  {
    id: "areas",
    label: "Estaciones Kanban",
    descripcion: "Tableros operativos por área de producción",
    rutaBase: "/area",
  },
  {
    id: "reportes",
    label: "Reportes y Tiempos",
    descripcion: "Métricas de rendimiento, rechazos y cuellos de botella",
    rutaBase: "/reportes",
  },
  {
    id: "configuracion",
    label: "Configuración",
    descripcion: "Usuarios, roles, áreas, catálogos y rutas",
    rutaBase: "/configuracion",
  },
];

export const PERMISOS_POR_ROL_DEFAULT: Record<RolUsuario, ModuloSistema[]> = {
  admin: [
    "dashboard",
    "ordenes",
    "crear_ot",
    "despachos",
    "clientes",
    "areas",
    "reportes",
    "configuracion",
  ],
  supervisor: [
    "dashboard",
    "ordenes",
    "crear_ot",
    "despachos",
    "clientes",
    "areas",
    "reportes",
  ],
  recepcion: ["dashboard", "ordenes", "crear_ot", "despachos", "clientes"],
  operador: ["areas"],
};

const VALID_MODULOS = new Set<string>(MODULOS_SISTEMA.map((m) => m.id));

/**
 * Devuelve la lista efectiva de módulos visibles para un usuario.
 * Si tiene permisos personalizados (`permisos_vistas`), se respetan;
 * el rol `admin` siempre conserva acceso a `configuracion`.
 */
export function obtenerPermisosUsuario(
  profile: Pick<ProfileRow, "rol" | "permisos_vistas"> | null | undefined
): ModuloSistema[] {
  if (!profile) return [];

  const base =
    Array.isArray(profile.permisos_vistas) && profile.permisos_vistas.length > 0
      ? (profile.permisos_vistas.filter((m) => VALID_MODULOS.has(m)) as ModuloSistema[])
      : [...(PERMISOS_POR_ROL_DEFAULT[profile.rol] || ["areas"])];

  if (profile.rol === "admin" && !base.includes("configuracion")) {
    base.push("configuracion");
  }

  return Array.from(new Set(base));
}

export function tienePermisoModulo(
  profile: Pick<ProfileRow, "rol" | "permisos_vistas"> | null | undefined,
  modulo: ModuloSistema
): boolean {
  return obtenerPermisosUsuario(profile).includes(modulo);
}

/**
 * Determina la ruta inicial más adecuada según los permisos y áreas del usuario.
 */
export function obtenerRutaInicioUsuario(
  profile:
    | (Pick<ProfileRow, "rol" | "permisos_vistas"> & {
        area?: AreaRow | null;
        areas?: AreaRow | null;
        areas_asignadas?: AreaRow[];
      })
    | null
    | undefined
): string {
  if (!profile) return "/login";

  const permisos = obtenerPermisosUsuario(profile);

  // Operador sin módulos administrativos va directo a su estación
  if (profile.rol === "operador" && !permisos.includes("dashboard")) {
    const firstArea =
      profile.areas_asignadas?.[0] || profile.area || profile.areas || null;
    if (firstArea?.slug) return `/area/${firstArea.slug}`;
  }

  if (permisos.includes("dashboard")) return "/dashboard";
  if (permisos.includes("ordenes")) return "/ordenes";
  if (permisos.includes("despachos")) return "/despachos";
  if (permisos.includes("clientes")) return "/clientes";
  if (permisos.includes("reportes")) return "/reportes";
  if (permisos.includes("configuracion")) return "/configuracion";

  if (permisos.includes("areas")) {
    const firstArea =
      profile.areas_asignadas?.[0] || profile.area || profile.areas || null;
    return firstArea?.slug ? `/area/${firstArea.slug}` : "/area/diseno-arte-final";
  }

  return "/dashboard";
}

/**
 * Mapea una ruta URL al módulo requerido para acceder a ella.
 */
export function obtenerModuloDeRuta(pathname: string): ModuloSistema | null {
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) return "dashboard";
  if (pathname === "/ordenes/nueva" || pathname.startsWith("/ordenes/nueva/")) return "crear_ot";
  if (pathname === "/ordenes" || pathname.startsWith("/ordenes/")) return "ordenes";
  if (pathname === "/despachos" || pathname.startsWith("/despachos/") || pathname === "/entregas") {
    return "despachos";
  }
  if (pathname === "/clientes" || pathname.startsWith("/clientes/")) return "clientes";
  if (pathname === "/area" || pathname.startsWith("/area/")) return "areas";
  if (pathname === "/reportes" || pathname.startsWith("/reportes/")) return "reportes";
  if (pathname === "/configuracion" || pathname.startsWith("/configuracion/")) {
    return "configuracion";
  }
  return null;
}
