import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ProfileRow, AreaRow } from "@/types/database";
import {
  obtenerModuloDeRuta,
  obtenerPermisosUsuario,
  obtenerRutaInicioUsuario,
} from "@/config/permisos";

type SessionProfile = ProfileRow & {
  areas?: AreaRow | null;
  areaSlugs?: string[];
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rutas públicas que no requieren autenticación
  const isPublicRoute =
    pathname === "/login" ||
    pathname.startsWith("/aprobar/") ||
    pathname.startsWith("/brand/") ||
    pathname === "/favicon.ico" ||
    pathname.startsWith("/_next/");

  // Verificar sesión local dev o sesión Supabase
  const devSessionCookie = request.cookies.get("nodo26_session");
  let profile: SessionProfile | null = null;

  if (devSessionCookie?.value) {
    try {
      profile = JSON.parse(devSessionCookie.value);
    } catch {
      profile = null;
    }
  }

  // Actualizar sesión Supabase si está configurado con credenciales reales
  let supabaseResponse = NextResponse.next({ request });
  let user = null;

  if (isSupabaseConfigured()) {
    try {
      const sessionRes = await updateSession(request);
      supabaseResponse = sessionRes.supabaseResponse;
      user = sessionRes.user;

      if (user && !profile) {
        const { data: profileData } = await sessionRes.supabase
          .from("profiles")
          .select("*, areas(*)")
          .eq("id", user.id)
          .single();
        profile = profileData as unknown as SessionProfile | null;
      }
    } catch {
      // Si Supabase remoto falla o no responde
    }
  }

  const isAuth = !!profile || !!user;

  // 1. Si no está autenticado y la ruta es protegida
  if (!isAuth && !isPublicRoute) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Si está autenticado
  if (isAuth && profile) {
    const homeUrl = obtenerRutaInicioUsuario(profile);

    // Si intenta entrar al login estando autenticado, redirigir a su pantalla de inicio
    if (pathname === "/login" || pathname === "/") {
      return NextResponse.redirect(new URL(homeUrl, request.url));
    }

    // Verificar permisos de módulo por ruta (en modo local también se revalida en AppLayout con mockStore vivo)
    const moduloRequerido = obtenerModuloDeRuta(pathname);
    if (moduloRequerido && !devSessionCookie?.value) {
      const permisos = obtenerPermisosUsuario(profile);
      if (!permisos.includes(moduloRequerido)) {
        return NextResponse.redirect(new URL(homeUrl, request.url));
      }
    }

    // Restricción de estación para operadores (soporta múltiples áreas asignadas)
    if (profile.rol === "operador" && pathname.startsWith("/area/")) {
      const slugSolicitado = pathname.split("/")[2];
      const allowedSlugs = profile.areaSlugs?.length
        ? profile.areaSlugs
        : profile.areas?.slug
        ? [profile.areas.slug]
        : [];

      if (
        !devSessionCookie?.value &&
        allowedSlugs.length > 0 &&
        slugSolicitado &&
        !allowedSlugs.includes(slugSolicitado)
      ) {
        return NextResponse.redirect(new URL(`/area/${allowedSlugs[0]}`, request.url));
      }
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
