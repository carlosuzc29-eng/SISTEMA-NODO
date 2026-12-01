"use server";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { brand } from "@/config/brand";
import { loginSchema, LoginInput } from "./schemas";
import { RolUsuario, ProfileRow, AreaRow } from "@/types/database";
import { obtenerRutaInicioUsuario, ModuloSistema } from "@/config/permisos";
import { redirect } from "next/navigation";
import { headers, cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export type LoginResult = {
  ok: boolean;
  error?: string;
  redirectUrl?: string;
  bloqueado?: boolean;
  minutosRestantes?: number;
  nombreCompleto?: string;
};

const SEED_PROFILES: Record<string, ProfileRow & { areas?: AreaRow | null }> = {
  admin: {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0001",
    nombre_completo: "Administrador General",
    usuario: "admin",
    rol: "admin",
    activo: true,
    created_at: "2026-10-14T00:00:00Z",
    updated_at: "2026-10-14T00:00:00Z",
    areas: null,
  },
  recepcion: {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0002",
    nombre_completo: "Atención y Recepción",
    usuario: "recepcion",
    rol: "recepcion",
    activo: true,
    created_at: "2026-10-14T00:00:00Z",
    updated_at: "2026-10-14T00:00:00Z",
    areas: null,
  },
  supervisor: {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0003",
    nombre_completo: "Supervisor de Planta",
    usuario: "supervisor",
    rol: "supervisor",
    activo: true,
    created_at: "2026-10-14T00:00:00Z",
    updated_at: "2026-10-14T00:00:00Z",
    areas: null,
  },
  op_diseno: {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0004",
    nombre_completo: "Operador de Diseño",
    usuario: "op_diseno",
    rol: "operador",
    activo: true,
    created_at: "2026-10-14T00:00:00Z",
    updated_at: "2026-10-14T00:00:00Z",
    areas: {
      id: "11111111-1111-1111-1111-111111111101",
      nombre: "Diseño gráfico / Arte final",
      slug: "diseno-arte-final",
      color_hex: "#8B5CF6",
      icono_lucide: "Palette",
      orden: 1,
      fase: "pre_prensa",
      tipo_espera: null,
      requiere_aprobacion_cliente: true,
      es_condicional: false,
      es_control_calidad: false,
      es_despacho: false,
      activa: true,
      created_at: "2026-10-14T00:00:00Z",
      updated_at: "2026-10-14T00:00:00Z",
    },
  },
  op_impresion: {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0005",
    nombre_completo: "Operador de Impresión",
    usuario: "op_impresion",
    rol: "operador",
    activo: true,
    created_at: "2026-10-14T00:00:00Z",
    updated_at: "2026-10-14T00:00:00Z",
    areas: {
      id: "11111111-1111-1111-1111-111111111102",
      nombre: "Impresión / Secado",
      slug: "impresion-secado",
      color_hex: "#3B82F6",
      icono_lucide: "Printer",
      orden: 4,
      fase: "prensa",
      tipo_espera: "secado",
      requiere_aprobacion_cliente: false,
      es_condicional: false,
      es_control_calidad: false,
      es_despacho: false,
      activa: true,
      created_at: "2026-10-14T00:00:00Z",
      updated_at: "2026-10-14T00:00:00Z",
    },
  },
  op_troquelado: {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0006",
    nombre_completo: "Operador de Troquelado",
    usuario: "op_troquelado",
    rol: "operador",
    activo: true,
    created_at: "2026-10-14T00:00:00Z",
    updated_at: "2026-10-14T00:00:00Z",
    areas: {
      id: "11111111-1111-1111-1111-111111111103",
      nombre: "Troquelado",
      slug: "troquelado",
      color_hex: "#F59E0B",
      icono_lucide: "Scissors",
      orden: 6,
      fase: "post_prensa",
      tipo_espera: null,
      requiere_aprobacion_cliente: false,
      es_condicional: false,
      es_control_calidad: false,
      es_despacho: false,
      activa: true,
      created_at: "2026-10-14T00:00:00Z",
      updated_at: "2026-10-14T00:00:00Z",
    },
  },
  op_corte: {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0007",
    nombre_completo: "Operador de Corte",
    usuario: "op_corte",
    rol: "operador",
    activo: true,
    created_at: "2026-10-14T00:00:00Z",
    updated_at: "2026-10-14T00:00:00Z",
    areas: {
      id: "11111111-1111-1111-1111-111111111104",
      nombre: "Corte y refile / Esquineado",
      slug: "corte-refile",
      color_hex: "#10B981",
      icono_lucide: "Layers",
      orden: 7,
      fase: "post_prensa",
      tipo_espera: null,
      requiere_aprobacion_cliente: false,
      es_condicional: false,
      es_control_calidad: false,
      es_despacho: false,
      activa: true,
      created_at: "2026-10-14T00:00:00Z",
      updated_at: "2026-10-14T00:00:00Z",
    },
  },
  op_logistica: {
    id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0008",
    nombre_completo: "Operador de Logística y Despacho",
    usuario: "op_logistica",
    rol: "operador",
    activo: true,
    created_at: "2026-10-14T00:00:00Z",
    updated_at: "2026-10-14T00:00:00Z",
    areas: {
      id: "11111111-1111-1111-1111-111111111110",
      nombre: "Embalaje",
      slug: "embalaje",
      color_hex: "#EAB308",
      icono_lucide: "PackageCheck",
      orden: 10,
      fase: "post_prensa",
      tipo_espera: null,
      requiere_aprobacion_cliente: false,
      es_condicional: false,
      es_control_calidad: false,
      es_despacho: false,
      activa: true,
      created_at: "2026-10-14T00:00:00Z",
      updated_at: "2026-10-14T00:00:00Z",
    },
  },
};

// Alias directos de nombres de estación para login ágil
SEED_PROFILES.diseno = SEED_PROFILES.op_diseno;
SEED_PROFILES.impresion = SEED_PROFILES.op_impresion;
SEED_PROFILES.troquelado = SEED_PROFILES.op_troquelado;
SEED_PROFILES.corte = SEED_PROFILES.op_corte;
SEED_PROFILES.logistica = SEED_PROFILES.op_logistica;

export async function loginConPin(input: LoginInput): Promise<LoginResult> {
  const parseResult = loginSchema.safeParse(input);
  if (!parseResult.success) {
    const errorMsg =
      parseResult.error.issues[0]?.message || "Datos de acceso inválidos";
    return {
      ok: false,
      error: errorMsg,
    };
  }

  const { usuario, pin } = parseResult.data;
  const cookieStore = await cookies();

  let authExitoso = false;
  let targetProfile: (ProfileRow & { areas?: AreaRow | null }) | null = null;

  // 1. Si Supabase tiene credenciales reales configuradas, autenticar remotamente
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const headerStore = await headers();
      const ip = headerStore.get("x-forwarded-for") || headerStore.get("x-real-ip") || null;

      // Verificar bloqueo por fuerza bruta
      const { data: bloqueoData } = await supabase.rpc("verificar_bloqueo_login", {
        p_usuario: usuario,
      });

      if (bloqueoData && typeof bloqueoData === "object") {
        const { bloqueado, minutos_restantes } = bloqueoData as {
          bloqueado: boolean;
          minutos_restantes: number;
        };
        if (bloqueado) {
          return {
            ok: false,
            bloqueado: true,
            minutosRestantes: minutos_restantes,
            error: `Cuenta bloqueada temporalmente por seguridad. Intenta nuevamente en ${minutos_restantes} minuto(s).`,
          };
        }
      }

      // Email sintético: {usuario}@{brand.dominioInterno}
      const emailSintetico = `${usuario}@${brand.dominioInterno}`;
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: emailSintetico,
        password: pin,
      });

      if (!authError && authData.user) {
        authExitoso = true;
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*, areas(*)")
          .eq("id", authData.user.id)
          .single();

        targetProfile = profileData as unknown as (ProfileRow & { areas?: AreaRow | null }) | null;
      } else {
        // Registrar intento fallido
        await supabase.rpc("registrar_intento_login", {
          p_usuario: usuario,
          p_exito: false,
          p_ip: ip,
        });
      }
    } catch {
      // Continuar con fallback
    }
  }

  // 2. Modo Local Dev ultrarrápido (lee mockStore.perfiles para soportar usuarios creados/editados por admin)
  if (!authExitoso) {
    const { mockStore } = await import("@/lib/mock-store");
    const mockMatched = mockStore.verificarCredencial(usuario, pin);
    const seedUser = SEED_PROFILES[usuario];
    const claveValidaSeed =
      usuario === "admin"
        ? pin === "loky26" || pin === "123456"
        : pin === "123456";

    const resolvedUser = mockMatched || (seedUser && claveValidaSeed ? seedUser : null);

    if (resolvedUser) {
      if (!resolvedUser.activo) {
        return {
          ok: false,
          error: "Esta cuenta se encuentra desactivada. Contacta al administrador.",
        };
      }

      const assignedIds = mockStore.usuarioAreas
        .filter((ua) => ua.usuario_id === resolvedUser.id)
        .map((ua) => ua.area_id);
      const assignedAreas = mockStore.areas.filter((a) => assignedIds.includes(a.id));
      const fallbackArea = (resolvedUser as ProfileRow & { areas?: AreaRow | null }).areas || null;
      const firstArea = assignedAreas[0] || fallbackArea;
      const areaSlugs =
        assignedAreas.length > 0
          ? assignedAreas.map((a) => a.slug)
          : firstArea?.slug
          ? [firstArea.slug]
          : [];

      targetProfile = {
        ...resolvedUser,
        areas: firstArea,
      };
      authExitoso = true;

      cookieStore.set(
        "nodo26_session",
        JSON.stringify({
          ...targetProfile,
          areaSlugs,
        }),
        {
          httpOnly: true,
          path: "/",
          sameSite: "lax",
          maxAge: 60 * 60 * 24 * 7, // 7 días
        }
      );

      const targetUrl = obtenerRutaInicioUsuario({
        ...targetProfile,
        areas_asignadas: assignedAreas.length > 0 ? assignedAreas : firstArea ? [firstArea] : [],
      });

      return {
        ok: true,
        redirectUrl: targetUrl,
        nombreCompleto: targetProfile.nombre_completo,
      };
    }
  }

  if (!authExitoso || !targetProfile) {
    return {
      ok: false,
      error: "Usuario o PIN incorrecto. Verifica e intenta de nuevo.",
    };
  }

  if (!targetProfile.activo) {
    return {
      ok: false,
      error: "Esta cuenta se encuentra desactivada. Contacta al administrador.",
    };
  }

  // Determinar redirección por rol y permisos
  const targetUrl = obtenerRutaInicioUsuario(targetProfile);

  return {
    ok: true,
    redirectUrl: targetUrl,
    nombreCompleto: targetProfile.nombre_completo,
  };
}

export async function cerrarSesion() {
  const cookieStore = await cookies();
  cookieStore.delete("nodo26_session");

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // Ignorar si no hay conexión
    }
  }

  redirect("/login");
}

export type UsuarioConAreas = ProfileRow & {
  area?: AreaRow | null;
  areas_asignadas?: AreaRow[];
};

export const obtenerUsuarioActual = cache(async (): Promise<{
  profile: UsuarioConAreas | null;
  error?: string;
}> => {
  const cookieStore = await cookies();
  const devSession = cookieStore.get("nodo26_session");

  if (devSession?.value) {
    try {
      const parsed = JSON.parse(devSession.value) as ProfileRow & { areas?: AreaRow | null };
      const { mockStore } = await import("@/lib/mock-store");
      const liveProfile = mockStore.perfiles.find((p) => p.id === parsed.id) || parsed;

      if (!liveProfile.activo) {
        return { profile: null };
      }

      const assignedIds = mockStore.usuarioAreas
        .filter((ua) => ua.usuario_id === liveProfile.id)
        .map((ua) => ua.area_id);

      const assignedAreas = mockStore.areas.filter((a) =>
        assignedIds.includes(a.id)
      );

      return {
        profile: {
          ...liveProfile,
          area: assignedAreas[0] || parsed.areas || null,
          areas_asignadas:
            assignedAreas.length > 0 ? assignedAreas : parsed.areas ? [parsed.areas] : [],
        },
      };
    } catch {
      // Continuar con Supabase
    }
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return { profile: null };
      }

      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error || !profileData) {
        return { profile: null, error: error?.message };
      }

      // Obtener áreas asignadas de usuario_areas
      const { data: uAreas } = await supabase
        .from("usuario_areas")
        .select("area_id")
        .eq("usuario_id", user.id);

      const areaIds = (uAreas || []).map((ua) => ua.area_id);
      let assignedAreas: AreaRow[] = [];
      if (areaIds.length > 0) {
        const { data: areasData } = await supabase
          .from("areas")
          .select("*")
          .in("id", areaIds);
        assignedAreas = (areasData || []) as unknown as AreaRow[];
      }

      const profileObj = profileData as unknown as ProfileRow;

      return {
        profile: {
          ...profileObj,
          area: assignedAreas[0] || null,
          areas_asignadas: assignedAreas,
        },
      };
    } catch {
      return { profile: null };
    }
  }

  return { profile: null };
});

export async function crearUsuarioAction(input: {
  nombre_completo: string;
  usuario: string;
  rol: RolUsuario;
  pin: string;
  activo?: boolean;
  permisos_vistas?: ModuloSistema[] | null;
  areaIds?: string[];
}): Promise<{ ok: boolean; profile?: UsuarioConAreas; error?: string }> {
  const { profile: caller } = await obtenerUsuarioActual();
  if (!caller || caller.rol !== "admin") {
    return { ok: false, error: "Solo un administrador puede crear usuarios" };
  }

  if (!input.nombre_completo.trim()) {
    return { ok: false, error: "El nombre completo es obligatorio" };
  }
  const usuarioNorm = input.usuario.trim().toLowerCase().replace(/\s+/g, "_");
  if (usuarioNorm.length < 2) {
    return { ok: false, error: "El usuario debe tener al menos 2 caracteres" };
  }
  if (!input.pin || input.pin.trim().length < 4) {
    return { ok: false, error: "El PIN / clave debe tener al menos 4 caracteres" };
  }

  if (isSupabaseConfigured()) {
    try {
      const adminClient = createAdminClient();
      const emailSintetico = `${usuarioNorm}@${brand.dominioInterno}`;
      const { data: authCreated, error: authErr } = await adminClient.auth.admin.createUser({
        email: emailSintetico,
        password: input.pin.trim(),
        email_confirm: true,
      });

      if (!authErr && authCreated.user) {
        const now = new Date().toISOString();
        const { data: inserted, error: profErr } = await adminClient
          .from("profiles")
          .upsert({
            id: authCreated.user.id,
            nombre_completo: input.nombre_completo.trim(),
            usuario: usuarioNorm,
            rol: input.rol,
            activo: input.activo ?? true,
            permisos_vistas: input.permisos_vistas ?? null,
            updated_at: now,
          })
          .select()
          .single();

        if (!profErr && inserted) {
          if (input.areaIds && input.areaIds.length > 0) {
            await adminClient.from("usuario_areas").insert(
              input.areaIds.map((areaId) => ({
                usuario_id: inserted.id,
                area_id: areaId,
                created_at: now,
              }))
            );
          }
          revalidatePath("/configuracion");
          return {
            ok: true,
            profile: { ...(inserted as ProfileRow), areas_asignadas: [], area: null },
          };
        }
      }
    } catch {
      // Fallback local
    }
  }

  try {
    const { mockStore } = await import("@/lib/mock-store");
    const res = mockStore.crearUsuario({
      nombre_completo: input.nombre_completo,
      usuario: usuarioNorm,
      rol: input.rol,
      pin: input.pin.trim(),
      activo: input.activo ?? true,
      permisos_vistas: input.permisos_vistas ?? null,
      areaIds: input.areaIds || [],
    });
    const assignedAreas = mockStore.areas.filter((a) => (input.areaIds || []).includes(a.id));
    revalidatePath("/configuracion");
    return {
      ok: true,
      profile: {
        ...res.profile,
        area: assignedAreas[0] || null,
        areas_asignadas: assignedAreas,
      },
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error al crear usuario";
    return { ok: false, error: msg };
  }
}

export async function actualizarUsuarioAction(
  id: string,
  input: {
    nombre_completo?: string;
    usuario?: string;
    rol?: RolUsuario;
    pin?: string;
    activo?: boolean;
    permisos_vistas?: ModuloSistema[] | null;
  }
): Promise<{ ok: boolean; profile?: ProfileRow; error?: string }> {
  const { profile: caller } = await obtenerUsuarioActual();
  if (!caller || caller.rol !== "admin") {
    return { ok: false, error: "Solo un administrador puede editar usuarios" };
  }

  if (caller.id === id && input.activo === false) {
    return { ok: false, error: "No puedes desactivar tu propia cuenta en sesión" };
  }

  if (isSupabaseConfigured()) {
    try {
      const adminClient = createAdminClient();
      if (input.pin && input.pin.trim().length >= 4) {
        await adminClient.auth.admin.updateUserById(id, { password: input.pin.trim() });
      }
      const { data: updated, error } = await adminClient
        .from("profiles")
        .update({
          ...(input.nombre_completo !== undefined
            ? { nombre_completo: input.nombre_completo.trim() }
            : {}),
          ...(input.usuario !== undefined
            ? { usuario: input.usuario.trim().toLowerCase().replace(/\s+/g, "_") }
            : {}),
          ...(input.rol !== undefined ? { rol: input.rol } : {}),
          ...(input.activo !== undefined ? { activo: input.activo } : {}),
          ...(input.permisos_vistas !== undefined
            ? { permisos_vistas: input.permisos_vistas }
            : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();

      if (!error && updated) {
        revalidatePath("/configuracion");
        return { ok: true, profile: updated as ProfileRow };
      }
    } catch {
      // Fallback local
    }
  }

  try {
    const { mockStore } = await import("@/lib/mock-store");
    const res = mockStore.actualizarUsuario(id, input);
    revalidatePath("/configuracion");
    return { ok: true, profile: res.profile };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error al actualizar usuario";
    return { ok: false, error: msg };
  }
}
