"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { OrdenRow, PrioridadOT, EstadoOT } from "@/types/database";
import { actualizarOrdenAction } from "@/features/ordenes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Pencil, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { normalizarEstadoOt } from "@/config/estados";

interface EditarOrdenModalProps {
  orden: OrdenRow;
  esAdmin: boolean;
}

export function EditarOrdenModal({ orden, esAdmin }: EditarOrdenModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [titulo, setTitulo] = useState(orden.titulo);
  const [cantidad, setCantidad] = useState(String(orden.cantidad));
  const [prioridad, setPrioridad] = useState<PrioridadOT>(orden.prioridad);
  const [fechaEntrega, setFechaEntrega] = useState(orden.fecha_entrega.split("T")[0] || orden.fecha_entrega);
  const [material, setMaterial] = useState(orden.material || "");
  const [medidas, setMedidas] = useState(orden.medidas || "");
  const [tintas, setTintas] = useState(orden.tintas || "");
  const [descripcion, setDescripcion] = useState(orden.descripcion || "");
  const [usaPlanchasExistentes, setUsaPlanchasExistentes] = useState(
    Boolean(orden.usa_planchas_existentes)
  );
  const [estado, setEstado] = useState<EstadoOT>(normalizarEstadoOt(orden.estado));
  const [isPending, startTransition] = useTransition();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) return;

    startTransition(async () => {
      const res = await actualizarOrdenAction(orden.id, {
        titulo: titulo.trim(),
        cantidad: Number(cantidad) || orden.cantidad,
        prioridad,
        fecha_entrega: fechaEntrega,
        material: material.trim() || null,
        medidas: medidas.trim() || null,
        tintas: tintas.trim() || null,
        descripcion: descripcion.trim() || null,
        usa_planchas_existentes: usaPlanchasExistentes,
        ...(esAdmin ? { estado } : {}),
      });

      if (res.ok) {
        toast.success("Orden actualizada correctamente");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo actualizar la orden");
      }
    });
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="rounded-xl text-xs font-medium gap-1.5"
      >
        <Pencil className="h-3.5 w-3.5" />
        <span>Editar OT</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Orden {orden.codigo}</DialogTitle>
            <DialogDescription>
              Modifica especificaciones, fechas, prioridad o estado de la orden.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">
                Título del trabajo *
              </label>
              <Input
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Cantidad *
                </label>
                <Input
                  type="number"
                  min={1}
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Prioridad
                </label>
                <select
                  value={prioridad}
                  onChange={(e) => setPrioridad(e.target.value as PrioridadOT)}
                  className="w-full h-9 text-xs rounded-lg border border-input bg-background px-3 font-medium"
                >
                  <option value="baja">Baja</option>
                  <option value="normal">Normal</option>
                  <option value="alta">Alta</option>
                  <option value="urgente">Urgente</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Fecha entrega *
                </label>
                <Input
                  type="date"
                  value={fechaEntrega}
                  onChange={(e) => setFechaEntrega(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Material
                </label>
                <Input
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="Ej. Cartulina Sulfatada 14 pts"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Medidas
                </label>
                <Input
                  value={medidas}
                  onChange={(e) => setMedidas(e.target.value)}
                  placeholder="Ej. 15 x 20 x 8 cm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Tintas
                </label>
                <Input
                  value={tintas}
                  onChange={(e) => setTintas(e.target.value)}
                  placeholder="Ej. 4/0 CMYK"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">
                Descripción / Instrucciones
              </label>
              <textarea
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Usa planchas existentes
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Indica si ya existen planchas en taller para este arte
                </p>
              </div>
              <Switch
                checked={usaPlanchasExistentes}
                onCheckedChange={setUsaPlanchasExistentes}
              />
            </div>

            {esAdmin && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">
                  Estado general de la orden (Admin)
                </label>
                <select
                  value={estado}
                  onChange={(e) => setEstado(e.target.value as EstadoOT)}
                  className="w-full h-9 text-xs rounded-lg border border-input bg-background px-3 font-medium"
                >
                  <option value="en_puerta">En Puerta</option>
                  <option value="en_produccion">En Producción</option>
                  <option value="lista_despacho">Lista para Despacho</option>
                  <option value="despachada">Despachada</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
                disabled={isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending || !titulo.trim()}>
                {isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
                Guardar Cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
