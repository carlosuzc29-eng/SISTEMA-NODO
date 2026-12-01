"use client";

import React, { useState, useTransition } from "react";
import { AreaRow, ProfileRow, RolUsuario } from "@/types/database";
import {
  MODULOS_SISTEMA,
  ModuloSistema,
  PERMISOS_POR_ROL_DEFAULT,
  obtenerPermisosUsuario,
} from "@/config/permisos";
import { crearUsuarioAction, actualizarUsuarioAction } from "@/features/auth/actions";
import { asignarAreasUsuarioAction } from "@/features/ordenes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Check, Loader2, X, Shield, KeyRound } from "lucide-react";
import { toast } from "sonner";

export type UsuarioConAreasItem = ProfileRow & {
  area?: AreaRow | null;
  areas_asignadas: AreaRow[];
};

interface UsuarioModalProps {
  usuarioEditar: UsuarioConAreasItem | null;
  areas: AreaRow[];
  onClose: () => void;
  onSaved: (usuario: UsuarioConAreasItem) => void;
}

export function UsuarioModal({
  usuarioEditar,
  areas,
  onClose,
  onSaved,
}: UsuarioModalProps) {
  const esEdicion = !!usuarioEditar;
  const [nombreCompleto, setNombreCompleto] = useState(
    usuarioEditar?.nombre_completo || ""
  );
  const [usuario, setUsuario] = useState(usuarioEditar?.usuario || "");
  const [rol, setRol] = useState<RolUsuario>(usuarioEditar?.rol || "operador");
  const [pin, setPin] = useState("");
  const [activo, setActivo] = useState(usuarioEditar ? usuarioEditar.activo : true);
  const [permisosVistas, setPermisosVistas] = useState<ModuloSistema[]>(
    usuarioEditar
      ? obtenerPermisosUsuario(usuarioEditar)
      : [...PERMISOS_POR_ROL_DEFAULT.operador]
  );
  const [areaIds, setAreaIds] = useState<string[]>(
    usuarioEditar ? usuarioEditar.areas_asignadas.map((a) => a.id) : []
  );
  const [isPending, startTransition] = useTransition();

  const handleRolChange = (nuevoRol: RolUsuario) => {
    setRol(nuevoRol);
    if (!esEdicion) {
      setPermisosVistas([...PERMISOS_POR_ROL_DEFAULT[nuevoRol]]);
    }
  };

  const toggleModulo = (modulo: ModuloSistema) => {
    if (rol === "admin" && modulo === "configuracion") return;
    setPermisosVistas((prev) =>
      prev.includes(modulo) ? prev.filter((m) => m !== modulo) : [...prev, modulo]
    );
  };

  const toggleArea = (areaId: string) => {
    setAreaIds((prev) =>
      prev.includes(areaId) ? prev.filter((id) => id !== areaId) : [...prev, areaId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreCompleto.trim() || !usuario.trim()) return;
    if (!esEdicion && pin.trim().length < 4) {
      toast.error("El PIN o clave debe tener al menos 4 caracteres");
      return;
    }

    startTransition(async () => {
      if (esEdicion && usuarioEditar) {
        const res = await actualizarUsuarioAction(usuarioEditar.id, {
          nombre_completo: nombreCompleto.trim(),
          usuario: usuario.trim().toLowerCase(),
          rol,
          activo,
          permisos_vistas: permisosVistas,
          ...(pin.trim().length >= 4 ? { pin: pin.trim() } : {}),
        });

        if (!res.ok || !res.profile) {
          toast.error(res.error || "No se pudo actualizar el usuario");
          return;
        }

        await asignarAreasUsuarioAction(usuarioEditar.id, areaIds);
        const assignedAreas = areas.filter((a) => areaIds.includes(a.id));

        onSaved({
          ...res.profile,
          area: assignedAreas[0] || null,
          areas_asignadas: assignedAreas,
        });
        toast.success("Usuario actualizado correctamente");
        onClose();
        return;
      }

      const res = await crearUsuarioAction({
        nombre_completo: nombreCompleto.trim(),
        usuario: usuario.trim().toLowerCase(),
        rol,
        pin: pin.trim(),
        activo,
        permisos_vistas: permisosVistas,
        areaIds,
      });

      if (!res.ok || !res.profile) {
        toast.error(res.error || "No se pudo crear el usuario");
        return;
      }

      onSaved({
        ...res.profile,
        areas_asignadas: res.profile.areas_asignadas || [],
      });
      toast.success(`Usuario @${res.profile.usuario} creado`);
      onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl border border-border/80 p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-border/60">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <h3 className="font-bold text-lg text-foreground">
              {esEdicion ? `Editar Usuario @${usuarioEditar?.usuario}` : "Crear Nuevo Usuario"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">
                Nombre Completo *
              </label>
              <Input
                placeholder="Ej. María Fernanda López"
                value={nombreCompleto}
                onChange={(e) => setNombreCompleto(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">
                Usuario de Acceso *
              </label>
              <Input
                placeholder="Ej. op_acabados"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value.toLowerCase().replace(/\s+/g, "_"))}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">
                Rol del Usuario *
              </label>
              <select
                value={rol}
                onChange={(e) => handleRolChange(e.target.value as RolUsuario)}
                className="w-full h-9 text-xs rounded-lg border border-input bg-background px-3 font-medium"
              >
                <option value="admin">Administrador (Control total)</option>
                <option value="supervisor">Supervisor de Planta</option>
                <option value="recepcion">Atención y Recepción</option>
                <option value="operador">Operador de Estación</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                <KeyRound className="h-3 w-3" />
                {esEdicion ? "Nuevo PIN / Clave (opcional)" : "PIN / Clave (4-30 caracteres) *"}
              </label>
              <Input
                type="password"
                placeholder={esEdicion ? "Dejar vacío para conservar actual" : "Ej. 123456"}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                required={!esEdicion}
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20">
            <div>
              <p className="text-xs font-semibold text-foreground">Cuenta Activa</p>
              <p className="text-[11px] text-muted-foreground">
                Si se desactiva, el usuario no podrá iniciar sesión ni operar
              </p>
            </div>
            <Switch checked={activo} onCheckedChange={setActivo} />
          </div>

          {/* Vistas y Módulos que puede ver */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Pantallas y Módulos que puede ver
              </span>
              <button
                type="button"
                onClick={() => setPermisosVistas([...PERMISOS_POR_ROL_DEFAULT[rol]])}
                className="text-[11px] font-medium text-primary hover:underline"
              >
                Restablecer sugeridos del rol
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {MODULOS_SISTEMA.map((mod) => {
                const checked = permisosVistas.includes(mod.id);
                const locked = rol === "admin" && mod.id === "configuracion";

                return (
                  <button
                    key={mod.id}
                    type="button"
                    disabled={locked}
                    onClick={() => toggleModulo(mod.id)}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-colors ${
                      checked
                        ? "bg-primary/10 border-primary/40 text-foreground"
                        : "bg-background border-border/60 text-muted-foreground hover:border-border"
                    } ${locked ? "opacity-75 cursor-not-allowed" : ""}`}
                  >
                    <div
                      className={`mt-0.5 h-3.5 w-3.5 rounded-xs border flex items-center justify-center shrink-0 ${
                        checked
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-muted-foreground/40 bg-background"
                      }`}
                    >
                      {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-semibold block">{mod.label}</span>
                      <span className="text-[11px] text-muted-foreground block leading-tight">
                        {mod.descripcion}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Estaciones de Producción Asignadas */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-foreground block">
              Estaciones Kanban Asignadas
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {areas.map((area) => {
                const selected = areaIds.includes(area.id);
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => toggleArea(area.id)}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs text-left transition-colors ${
                      selected
                        ? "bg-primary/10 border-primary/40 text-primary font-semibold"
                        : "bg-background border-border/60 text-muted-foreground hover:border-border"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: area.color_hex }}
                    />
                    <span className="truncate">{area.nombre}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-border/60">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
              {esEdicion ? "Guardar Cambios" : "Crear Usuario"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
