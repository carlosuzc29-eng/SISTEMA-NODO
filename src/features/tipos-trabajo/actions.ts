"use server";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { TipoTrabajoRow, AreaRow, MotivoPausaRow } from "@/types/database";
import { mockStore } from "@/lib/mock-store";
import { revalidatePath } from "next/cache";

export const obtenerAreas = cache(async (): Promise<AreaRow[]> => {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("areas")
        .select("*")
        .eq("activa", true)
        .order("orden", { ascending: true });

      if (!error && data && data.length > 0) {
        return data;
      }
    } catch {
      // Fallback
    }
  }

  return [...mockStore.areas]
    .filter((a) => a.activa)
    .sort((a, b) => a.orden - b.orden);
});

export const obtenerTodasLasAreas = cache(async (): Promise<AreaRow[]> => {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("areas")
        .select("*")
        .order("orden", { ascending: true });

      if (!error && data && data.length > 0) {
        return data;
      }
    } catch {
      // Fallback
    }
  }

  return [...mockStore.areas].sort((a, b) => a.orden - b.orden);
});

export const obtenerTiposTrabajo = cache(async (): Promise<TipoTrabajoRow[]> => {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("tipos_trabajo")
        .select("*")
        .eq("activo", true)
        .order("nombre", { ascending: true });

      if (!error && data && data.length > 0) {
        return data;
      }
    } catch {
      // Fallback
    }
  }

  return [...mockStore.tiposTrabajo].filter((t) => t.activo);
});

export const obtenerTodosLosTiposTrabajo = cache(async (): Promise<TipoTrabajoRow[]> => {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("tipos_trabajo")
        .select("*")
        .order("nombre", { ascending: true });

      if (!error && data && data.length > 0) {
        return data;
      }
    } catch {
      // Fallback
    }
  }

  return [...mockStore.tiposTrabajo];
});

export const obtenerMotivosPausa = cache(async (): Promise<MotivoPausaRow[]> => {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("motivos_pausa")
        .select("*")
        .eq("activo", true);

      if (!error && data && data.length > 0) {
        return data;
      }
    } catch {
      // Fallback
    }
  }

  return [...mockStore.motivosPausa].filter((m) => m.activo);
});

export const obtenerTodosLosMotivosPausa = cache(async (): Promise<MotivoPausaRow[]> => {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.from("motivos_pausa").select("*");

      if (!error && data && data.length > 0) {
        return data;
      }
    } catch {
      // Fallback
    }
  }

  return [...mockStore.motivosPausa];
});

export async function crearTipoTrabajo(input: {
  nombre: string;
  descripcion?: string | null;
  icono?: string;
  ruta: string[];
}): Promise<{ ok: boolean; tipo?: TipoTrabajoRow; error?: string }> {
  if (!input.nombre.trim()) {
    return { ok: false, error: "El nombre es obligatorio" };
  }
  if (!input.ruta || input.ruta.length === 0) {
    return { ok: false, error: "Debes seleccionar al menos un área para la ruta" };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("tipos_trabajo")
        .insert({
          nombre: input.nombre,
          descripcion: input.descripcion || null,
          icono: input.icono || "Box",
          ruta: input.ruta,
          modelo_empaque_id: null,
          activo: true,
        })
        .select()
        .single();

      if (!error && data) {
        revalidatePath("/configuracion");
        return { ok: true, tipo: data };
      }
    } catch {
      // Local fallback
    }
  }

  const nuevo: TipoTrabajoRow = {
    id: crypto.randomUUID(),
    nombre: input.nombre,
    descripcion: input.descripcion || null,
    icono: input.icono || "Box",
    ruta: input.ruta,
    modelo_empaque_id: null,
    activo: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  mockStore.tiposTrabajo.push(nuevo);
  revalidatePath("/configuracion");
  revalidatePath("/ordenes/nueva");
  return { ok: true, tipo: nuevo };
}

export async function actualizarTipoTrabajoAction(
  id: string,
  input: {
    nombre?: string;
    descripcion?: string | null;
    ruta?: string[];
    activo?: boolean;
  }
): Promise<{ ok: boolean; tipo?: TipoTrabajoRow; error?: string }> {
  if (input.nombre !== undefined && !input.nombre.trim()) {
    return { ok: false, error: "El nombre es obligatorio" };
  }
  if (input.ruta !== undefined && input.ruta.length === 0) {
    return { ok: false, error: "La ruta debe tener al menos un área" };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("tipos_trabajo")
        .update({
          ...(input.nombre !== undefined ? { nombre: input.nombre.trim() } : {}),
          ...(input.descripcion !== undefined ? { descripcion: input.descripcion || null } : {}),
          ...(input.ruta !== undefined ? { ruta: input.ruta } : {}),
          ...(input.activo !== undefined ? { activo: input.activo } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();

      if (!error && data) {
        revalidatePath("/configuracion");
        revalidatePath("/ordenes/nueva");
        return { ok: true, tipo: data };
      }
    } catch {
      // Local fallback
    }
  }

  try {
    const res = mockStore.actualizarTipoTrabajo(id, {
      ...(input.nombre !== undefined ? { nombre: input.nombre.trim() } : {}),
      ...(input.descripcion !== undefined ? { descripcion: input.descripcion || null } : {}),
      ...(input.ruta !== undefined ? { ruta: input.ruta } : {}),
      ...(input.activo !== undefined ? { activo: input.activo } : {}),
    });
    revalidatePath("/configuracion");
    revalidatePath("/ordenes/nueva");
    return { ok: true, tipo: res.tipo };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error al actualizar tipo de trabajo";
    return { ok: false, error: message };
  }
}

export async function crearAreaAction(input: {
  nombre: string;
  color_hex?: string;
  fase: AreaRow["fase"];
  orden?: number;
  tipo_espera?: AreaRow["tipo_espera"];
}): Promise<{ ok: boolean; area?: AreaRow; error?: string }> {
  if (!input.nombre.trim()) {
    return { ok: false, error: "El nombre del área es obligatorio" };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const slug = input.nombre
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const { data, error } = await supabase
        .from("areas")
        .insert({
          nombre: input.nombre.trim(),
          slug,
          color_hex: input.color_hex || "#3B82F6",
          icono_lucide: "Layers",
          orden: input.orden ?? 99,
          fase: input.fase,
          tipo_espera: input.tipo_espera ?? null,
          requiere_aprobacion_cliente: false,
          es_control_calidad: false,
          es_despacho: false,
          es_condicional: false,
          activa: true,
        })
        .select()
        .single();

      if (!error && data) {
        revalidatePath("/configuracion");
        revalidatePath("/dashboard");
        revalidatePath("/area", "layout");
        return { ok: true, area: data };
      }
    } catch {
      // Fallback local
    }
  }

  try {
    const res = mockStore.crearArea(input);
    revalidatePath("/configuracion");
    revalidatePath("/dashboard");
    revalidatePath("/area", "layout");
    return { ok: true, area: res.area };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error al crear área";
    return { ok: false, error: message };
  }
}

export async function actualizarAreaAction(
  id: string,
  input: Partial<
    Pick<
      AreaRow,
      | "nombre"
      | "color_hex"
      | "fase"
      | "orden"
      | "activa"
      | "tipo_espera"
      | "requiere_aprobacion_cliente"
      | "es_condicional"
      | "es_control_calidad"
      | "es_despacho"
    >
  >
): Promise<{ ok: boolean; area?: AreaRow; error?: string }> {
  if (input.nombre !== undefined && !input.nombre.trim()) {
    return { ok: false, error: "El nombre del área es obligatorio" };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("areas")
        .update({
          ...input,
          ...(input.nombre ? { nombre: input.nombre.trim() } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();

      if (!error && data) {
        revalidatePath("/configuracion");
        revalidatePath("/dashboard");
        revalidatePath("/area", "layout");
        return { ok: true, area: data };
      }
    } catch {
      // Fallback local
    }
  }

  try {
    const res = mockStore.actualizarArea(id, {
      ...input,
      ...(input.nombre ? { nombre: input.nombre.trim() } : {}),
    });
    revalidatePath("/configuracion");
    revalidatePath("/dashboard");
    revalidatePath("/area", "layout");
    return { ok: true, area: res.area };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error al actualizar área";
    return { ok: false, error: message };
  }
}

export async function crearMotivoPausaAction(texto: string): Promise<{
  ok: boolean;
  motivo?: MotivoPausaRow;
  error?: string;
}> {
  if (!texto.trim()) {
    return { ok: false, error: "El texto del motivo es obligatorio" };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("motivos_pausa")
        .insert({ texto: texto.trim(), activo: true })
        .select()
        .single();

      if (!error && data) {
        revalidatePath("/configuracion");
        revalidatePath("/area", "layout");
        return { ok: true, motivo: data };
      }
    } catch {
      // Fallback local
    }
  }

  const res = mockStore.crearMotivoPausa(texto);
  revalidatePath("/configuracion");
  revalidatePath("/area", "layout");
  return { ok: true, motivo: res.motivo };
}

export async function actualizarMotivoPausaAction(
  id: string,
  input: { texto?: string; activo?: boolean }
): Promise<{ ok: boolean; motivo?: MotivoPausaRow; error?: string }> {
  if (input.texto !== undefined && !input.texto.trim()) {
    return { ok: false, error: "El texto del motivo no puede estar vacío" };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("motivos_pausa")
        .update({
          ...(input.texto !== undefined ? { texto: input.texto.trim() } : {}),
          ...(input.activo !== undefined ? { activo: input.activo } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();

      if (!error && data) {
        revalidatePath("/configuracion");
        revalidatePath("/area", "layout");
        return { ok: true, motivo: data };
      }
    } catch {
      // Fallback local
    }
  }

  try {
    const res = mockStore.actualizarMotivoPausa(id, input);
    revalidatePath("/configuracion");
    revalidatePath("/area", "layout");
    return { ok: true, motivo: res.motivo };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Error al actualizar motivo";
    return { ok: false, error: message };
  }
}
