"use client";

import { Box, ArrowLeft, Save, Plus, Trash2, Loader2, AlertCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { DailyFormShift } from "@/lib/api";
import { useDailyFormSubmit } from "@/hooks/useDailyFormSubmit";
import { useAuth } from "@/components/auth/AuthProvider";

type Cumplimiento = "cumple" | "no_cumple" | "no_aplica";

// Los 5 criterios de aceptación (SGC-AM-011-F): si alguno queda en
// "no_cumple", el backend exige que el producto quede "rechazado" o lleve
// una observación (ver findMateriasPrimasCriterioViolations en el backend).
const CRITERIOS: { key: keyof Pick<ProductoRow, "empaqueIntegro" | "aptoContactoAlimentos" | "rotuladoCompleto" | "organolepticasOk" | "transporteHigienico">; label: string }[] = [
  { key: "empaqueIntegro", label: "Empaque íntegro" },
  { key: "aptoContactoAlimentos", label: "Apto para contacto con alimentos" },
  { key: "rotuladoCompleto", label: "Rotulado completo" },
  { key: "organolepticasOk", label: "Características organolépticas" },
  { key: "transporteHigienico", label: "Transporte higiénico" },
];

interface ProductoRow {
  id: number;
  producto: string;
  lote: string;
  fechaVencimiento: string;
  cantidad: string;
  temperatura: string;
  temperaturaNoAplica: boolean;
  empaqueOk: boolean;
  empaqueIntegro: Cumplimiento;
  aptoContactoAlimentos: Cumplimiento;
  rotuladoCompleto: Cumplimiento;
  organolepticasOk: Cumplimiento;
  transporteHigienico: Cumplimiento;
  observaciones: string;
  estado: "ok" | "rechazado";
}

let nextRowId = 1;

function emptyRow(): ProductoRow {
  return {
    id: nextRowId++,
    producto: "",
    lote: "",
    fechaVencimiento: "",
    cantidad: "",
    temperatura: "",
    temperaturaNoAplica: false,
    empaqueOk: true,
    empaqueIntegro: "cumple",
    aptoContactoAlimentos: "cumple",
    rotuladoCompleto: "cumple",
    organolepticasOk: "cumple",
    transporteHigienico: "cumple",
    observaciones: "",
    estado: "ok",
  };
}

function hasNoCumple(row: ProductoRow): boolean {
  return CRITERIOS.some((c) => row[c.key] === "no_cumple");
}

// "ok" exige o bien ningún criterio en no_cumple, o una observación que
// documente por qué puede aceptarse igual (mismo criterio que el backend).
function okBlocked(row: ProductoRow): boolean {
  return hasNoCumple(row) && !row.observaciones.trim();
}

export default function FormatoMateriasPrimas() {
  const { user } = useAuth();
  const [items, setItems] = useState<ProductoRow[]>([emptyRow()]);
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [shift, setShift] = useState<DailyFormShift | "">("");
  const [proveedor, setProveedor] = useState("");
  const [facturaRemision, setFacturaRemision] = useState("");
  const [responsable, setResponsable] = useState(() => user?.fullName ?? "");
  const [observations, setObservations] = useState("");
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null);

  const {
    sedes,
    sedesError,
    sedeId,
    setSedeId,
    showSedeSelector,
    isSubmitting,
    saveState,
    errorMessage,
    validationDetails,
    submit,
  } = useDailyFormSubmit("materias_primas");

  const updateRow = (id: number, field: keyof ProductoRow, value: string | boolean) => {
    setItems((rows) =>
      rows.map((row) => {
        if (row.id !== id) return row;
        const next = { ...row, [field]: value };
        // Guía hacia "rechazado": si un criterio pasa a no_cumple mientras el
        // producto está "ok", no lo dejamos marcado como "ok" en silencio.
        if (CRITERIOS.some((c) => c.key === field) && value === "no_cumple" && next.estado === "ok") {
          next.estado = "rechazado";
        }
        return next;
      }),
    );
  };

  const addRow = () => setItems((rows) => [...rows, emptyRow()]);
  const removeRow = (id: number) => setItems((rows) => (rows.length > 1 ? rows.filter((row) => row.id !== id) : rows));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlockedMessage(null);

    const blockedIndex = items.findIndex((row) => row.estado === "ok" && okBlocked(row));
    if (blockedIndex !== -1) {
      setBlockedMessage(
        `El producto #${blockedIndex + 1} tiene un criterio en "No cumple": márcalo como Rechazado o escribe una observación antes de guardar.`,
      );
      return;
    }

    await submit({
      formDate,
      shift,
      observations,
      payload: {
        proveedor,
        facturaRemision: facturaRemision || undefined,
        responsable,
        productos: items.map((row) => ({
          producto: row.producto,
          lote: row.lote || undefined,
          fechaVencimiento: row.fechaVencimiento || undefined,
          cantidad: row.cantidad,
          temperatura: row.temperaturaNoAplica ? "no_aplica" : row.temperatura ? Number(row.temperatura) : undefined,
          empaqueOk: row.empaqueOk,
          empaqueIntegro: row.empaqueIntegro,
          aptoContactoAlimentos: row.aptoContactoAlimentos,
          rotuladoCompleto: row.rotuladoCompleto,
          organolepticasOk: row.organolepticasOk,
          transporteHigienico: row.transporteHigienico,
          observaciones: row.observaciones || undefined,
          estado: row.estado,
        })),
      },
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Link
        href="/formatos"
        className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-purple-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Volver a Formatos
      </Link>

      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <div className="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400 p-2 rounded-xl">
              <Box className="w-6 h-6" />
            </div>
            Recepción de Materias Primas
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Evaluación de los insumos al recibirlos del proveedor (temperatura, empaque, características).
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-border/50 p-6 space-y-8">
        {sedesError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm font-medium">
            {sedesError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {showSedeSelector && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Sede</label>
              <select
                required
                value={sedeId}
                onChange={(e) => setSedeId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all"
              >
                <option value="" disabled>Selecciona una sede</option>
                {sedes?.map((sede) => (
                  <option key={sede.id} value={sede.id}>{sede.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Fecha</label>
            <input
              type="date"
              required
              value={formDate}
              onChange={(e) => setFormDate(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Proveedor</label>
            <input
              type="text"
              required
              placeholder="Nombre del proveedor"
              value={proveedor}
              onChange={(e) => setProveedor(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Factura / Remisión</label>
            <input
              type="text"
              placeholder="Nro de factura"
              value={facturaRemision}
              onChange={(e) => setFacturaRemision(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Responsable</label>
            <input
              type="text"
              required
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Turno (opcional)</label>
          <select
            value={shift}
            onChange={(e) => setShift(e.target.value as DailyFormShift | "")}
            className="w-full md:w-1/4 bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all"
          >
            <option value="">Sin especificar</option>
            <option value="manana">Mañana</option>
            <option value="tarde">Tarde</option>
            <option value="noche">Noche</option>
          </select>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Productos Recibidos</h3>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => {
              const blocked = item.estado === "ok" && okBlocked(item);
              return (
                <div
                  key={item.id}
                  className={`border rounded-xl p-4 space-y-4 ${
                    blocked ? "border-amber-400 dark:border-amber-600 bg-amber-50/50 dark:bg-amber-900/10" : "border-border/50 bg-slate-50 dark:bg-slate-800/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      Producto #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeRow(item.id)}
                      disabled={items.length === 1}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-3">
                    <div className="md:col-span-2 space-y-1">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Producto</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: Pechuga de pollo"
                        value={item.producto}
                        onChange={(e) => updateRow(item.id, "producto", e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Lote</label>
                      <input
                        type="text"
                        placeholder="Lote"
                        value={item.lote}
                        onChange={(e) => updateRow(item.id, "lote", e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Fecha vencimiento</label>
                      <input
                        type="date"
                        value={item.fechaVencimiento}
                        onChange={(e) => updateRow(item.id, "fechaVencimiento", e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Cantidad</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: 5 Kg"
                        value={item.cantidad}
                        onChange={(e) => updateRow(item.id, "cantidad", e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Temp (°C)</label>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Ej: 4.0"
                        disabled={item.temperaturaNoAplica}
                        value={item.temperatura}
                        onChange={(e) => updateRow(item.id, "temperatura", e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      <label className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={item.temperaturaNoAplica}
                          onChange={(e) => {
                            updateRow(item.id, "temperaturaNoAplica", e.target.checked);
                            if (e.target.checked) updateRow(item.id, "temperatura", "");
                          }}
                          className="w-3.5 h-3.5 text-purple-600 rounded focus:ring-purple-500 cursor-pointer"
                        />
                        No aplica
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.empaqueOk}
                        onChange={(e) => updateRow(item.id, "empaqueOk", e.target.checked)}
                        className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500 cursor-pointer"
                      />
                      <span className="text-sm text-slate-700 dark:text-slate-300">Empaque OK</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Estado</span>
                      <select
                        value={item.estado}
                        onChange={(e) => updateRow(item.id, "estado", e.target.value)}
                        className={`border border-border rounded px-2 py-1.5 text-sm outline-none font-medium ${
                          item.estado === "rechazado"
                            ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400"
                            : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400"
                        }`}
                      >
                        <option value="ok" disabled={okBlocked(item)}>Aceptado</option>
                        <option value="rechazado">Rechazado</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      Criterios de aceptación
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {CRITERIOS.map((criterio) => (
                        <div key={criterio.key} className="space-y-1">
                          <label className="text-xs text-slate-500 dark:text-slate-400">{criterio.label}</label>
                          <select
                            value={item[criterio.key]}
                            onChange={(e) => updateRow(item.id, criterio.key, e.target.value)}
                            className={`w-full border border-border rounded px-2 py-1.5 text-xs outline-none font-medium ${
                              item[criterio.key] === "no_cumple"
                                ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400"
                                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            <option value="cumple">Cumple</option>
                            <option value="no_cumple">No cumple</option>
                            <option value="no_aplica">No aplica</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>

                  {hasNoCumple(item) && (
                    <div className="bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-400 px-3 py-2 rounded-lg text-xs font-medium flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      Hay un criterio en &quot;No cumple&quot;: el producto debe quedar como Rechazado, o bien debes
                      explicar en observaciones por qué puede aceptarse de todas formas.
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Observaciones {hasNoCumple(item) && "(requerida)"}
                    </label>
                    <textarea
                      rows={2}
                      value={item.observaciones}
                      onChange={(e) => updateRow(item.id, "observaciones", e.target.value)}
                      placeholder="Notas sobre este producto..."
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none resize-none"
                    />
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={addRow}
              className="mt-2 flex items-center gap-1 text-sm font-medium text-purple-600 hover:text-purple-700 transition-colors px-2 py-1 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-md"
            >
              <Plus className="w-4 h-4" />
              Añadir Producto
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Observaciones (opcional)</label>
          <textarea
            rows={2}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            placeholder="Notas adicionales sobre el registro..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none transition-all resize-none"
          />
        </div>

        {blockedMessage && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-900/50 text-amber-800 dark:text-amber-400 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {blockedMessage}
          </div>
        )}

        {saveState === "success" && (
          <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Registro guardado con éxito.
          </div>
        )}

        {saveState === "error" && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm space-y-2">
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMessage}
            </div>
            {validationDetails && validationDetails.length > 0 && (
              <ul className="list-disc list-inside text-xs space-y-1 pl-1">
                {validationDetails.map((d, i) => (
                  <li key={i}>
                    <span className="font-mono">{d.path}</span>: {d.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="pt-4 border-t border-border flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-purple-600 hover:bg-purple-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-sm shadow-purple-500/30 flex items-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Guardar Recepción
          </button>
        </div>
      </form>
    </div>
  );
}
