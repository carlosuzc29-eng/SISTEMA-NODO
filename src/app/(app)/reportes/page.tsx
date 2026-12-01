import { requireModuloAccess } from "@/features/auth/guards";
import { obtenerDashboardData } from "@/features/dashboard/actions";
import { obtenerOrdenes } from "@/features/ordenes/actions";
import { mockStore } from "@/lib/mock-store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, Clock, AlertTriangle, CheckCircle2, Layers } from "lucide-react";
import { normalizarEstadoOt } from "@/config/estados";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Reportes y Tiempos — Control de Producción",
};

export default async function ReportesPage() {
  await requireModuloAccess("reportes");

  const [dashboard, ordenes] = await Promise.all([
    obtenerDashboardData(),
    obtenerOrdenes(),
  ]);

  const totalPorEstado = {
    en_puerta: ordenes.filter((o) => normalizarEstadoOt(o.estado) === "en_puerta").length,
    en_produccion: ordenes.filter((o) => normalizarEstadoOt(o.estado) === "en_produccion").length,
    lista_despacho: ordenes.filter((o) => normalizarEstadoOt(o.estado) === "lista_despacho").length,
    despachada: ordenes.filter((o) => normalizarEstadoOt(o.estado) === "despachada").length,
  };

  const tiemposPorArea = dashboard.flujoAreas.map((f) => {
    const etapasArea = mockStore.etapas.filter((e) => e.area_id === f.area.id);
    const terminadas = etapasArea.filter((e) => e.estado === "terminada");
    const totalMin = terminadas.reduce((acc, e) => acc + (e.minutos_trabajados || 0), 0);
    const promedioMin = terminadas.length > 0 ? Math.round(totalMin / terminadas.length) : 0;

    return {
      ...f,
      terminadas: terminadas.length,
      promedioMin,
    };
  });

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-border/60">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <BarChart3 className="h-4 w-4" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Reportes y Tiempos de Planta
          </h2>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Resumen operativo por estación, tiempos promedio trabajados y estado general de órdenes.
        </p>
      </div>

      {/* Resumen por Estado */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-1">
            <CardDescription className="text-xs font-mono uppercase">En Puerta</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">{totalPorEstado.en_puerta}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-1">
            <CardDescription className="text-xs font-mono uppercase">En Producción</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">{totalPorEstado.en_produccion}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-1">
            <CardDescription className="text-xs font-mono uppercase">Listas Despacho</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">{totalPorEstado.lista_despacho}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-1">
            <CardDescription className="text-xs font-mono uppercase">Despachadas</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">{totalPorEstado.despachada}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Rendimiento por Estación */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            Carga y Tiempo Promedio por Estación
          </CardTitle>
          <CardDescription className="text-xs">
            Estaciones con mayor acumulación marcadas como cuello de botella.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border/60">
            {tiemposPorArea.map((item) => (
              <div
                key={item.area.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: item.area.color_hex }}
                  />
                  <span className="font-semibold text-foreground">{item.area.nombre}</span>
                  {item.esCuelloBotella && (
                    <Badge variant="destructive" className="text-[11px] gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Cuello de botella
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-4 text-muted-foreground font-mono tabular-nums">
                  <span>Cola: {item.enCola}</span>
                  <span>Proceso: {item.enProceso}</span>
                  <span>Espera: {item.pausadas}</span>
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {item.terminadas} fin.
                  </span>
                  <span className="flex items-center gap-1 text-foreground font-semibold">
                    <Clock className="h-3.5 w-3.5" />
                    {item.promedioMin} min prom.
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
