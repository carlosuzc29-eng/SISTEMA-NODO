import { redirect } from "next/navigation";
import { obtenerUsuarioActual } from "./actions";
import {
  ModuloSistema,
  obtenerRutaInicioUsuario,
  tienePermisoModulo,
} from "@/config/permisos";

/**
 * Verifica en Server Component que el usuario tenga acceso al módulo.
 * Usa `obtenerUsuarioActual` (cacheado por request).
 */
export async function requireModuloAccess(modulo: ModuloSistema) {
  const { profile } = await obtenerUsuarioActual();
  if (!profile) {
    redirect("/login");
  }
  if (!tienePermisoModulo(profile, modulo)) {
    redirect(obtenerRutaInicioUsuario(profile));
  }
  return profile;
}
