import { obtenerClientes } from "@/features/clientes/actions";
import { obtenerOrdenes } from "@/features/ordenes/actions";
import { requireModuloAccess } from "@/features/auth/guards";
import { ClientesClientView } from "./clientes-client-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Directorio de Clientes — Control de Producción",
};

export default async function ClientesPage() {
  await requireModuloAccess("clientes");
  const [clientes, ordenes] = await Promise.all([
    obtenerClientes(),
    obtenerOrdenes(),
  ]);

  return <ClientesClientView clientes={clientes} ordenes={ordenes} />;
}
