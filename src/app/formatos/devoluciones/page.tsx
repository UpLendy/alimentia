"use client";

import { ArrowLeft, Save, Undo2, Plus, Trash2, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { DailyFormShift } from "@/lib/api";
import { useDailyFormSubmit } from "@/hooks/useDailyFormSubmit";
import { useAuth } from "@/components/auth/AuthProvider";

type DisposicionFinal = "destruccion" | "reproceso" | "reingreso_inventario" | "otro";

const DISPOSICION_OPTIONS: { value: DisposicionFinal; label: string }[] = [
  { value: "destruccion", label: "Destrucción" },
  { value: "reproceso", label: "Reproceso" },
  { value: "reingreso_inventario", label: "Reingreso a inventario" },
  { value: "otro", label: "Otro" },
];

interface DevolucionRow {
  id: number;
  producto: string;
  cantidadDevuelta: string;
  lote: string;
  fechaVencimiento: string;
  causa: string;
  disposicionFinal: DisposicionFinal;
  observaciones: string;
}

let nextRowId = 1;

function emptyRow(): DevolucionRow {
  return {
    id: nextRowId++,
    producto: "",
    cantidadDevuelta: "",
    lote: "",
    fechaVencimiento: "",
    causa: "",
    disposicionFinal: "destruccion",
    observaciones: "",
  };
}

export default function FormatoDevoluciones() {
  const { user } = useAuth();
  const [items, setItems] = useState<DevolucionRow[]>([emptyRow()]);
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [shift, setShift] = useState<DailyFormShift | "">("");
  const [responsable, setResponsable] = useState(() => user?.fullName ?? "");
  const [verificadoPor, setVerificadoPor] = useState("");
  const [observations, setObservations] = useState("");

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
  } = useDailyFormSubmit("devoluciones");

  const updateRow = (id: number, field: keyof DevolucionRow, value: string) => {
    setItems((rows) => rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const addRow = () => setItems((rows) => [...rows, emptyRow()]);
  const removeRow = (id: number) => setItems((rows) => (rows.length > 1 ? rows.filter((row) => row.id !== id) : rows));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submit({
      formDate,
      shift,
      observations,
      payload: {
        responsable,
        verificadoPor: verificadoPor || undefined,
        items: items.map((row) => ({
          producto: row.producto,
          cantidadDevuelta: row.cantidadDevuelta,
          lote: row.lote || undefined,
          fechaVencimiento: row.fechaVencimiento || undefined,
          causa: row.causa,
          disposicionFinal: row.disposicionFinal,
          observaciones: row.observaciones || undefined,
        })),
      },
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Link
        href="/formatos"
        className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-rose-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Volver a Formatos
      </Link>

      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <div className="bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 p-2 rounded-xl">
              <Undo2 className="w-6 h-6" />
            </div>
            Control de Devoluciones
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Registro de producto devuelto y su disposición final.
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-border/50 p-6 space-y-8">
        {sedesError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm font-medium">
            {sedesError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {showSedeSelector && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Sede</label>
              <select
                required
                value={sedeId}
                onChange={(e) => setSedeId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-rose-500 outline-none transition-all"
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
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-rose-500 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Responsable</label>
            <input
              type="text"
              required
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-rose-500 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Verificado Por (opcional)</label>
            <input
              type="text"
              value={verificadoPor}
              onChange={(e) => setVerificadoPor(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-rose-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Turno (opcional)</label>
          <select
            value={shift}
            onChange={(e) => setShift(e.target.value as DailyFormShift | "")}
            className="w-full md:w-1/4 bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-rose-500 outline-none transition-all"
          >
            <option value="">Sin especificar</option>
            <option value="manana">Mañana</option>
            <option value="tarde">Tarde</option>
            <option value="noche">Noche</option>
          </select>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Productos Devueltos</h3>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => (
              <div key={item.id} className="border border-border/50 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Devolución #{idx + 1}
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

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Producto</label>
                    <input
                      type="text"
                      required
                      value={item.producto}
                      onChange={(e) => updateRow(item.id, "producto", e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Cantidad</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: 10 Kg"
                      value={item.cantidadDevuelta}
                      onChange={(e) => updateRow(item.id, "cantidadDevuelta", e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Lote (opcional)</label>
                    <input
                      type="text"
                      value={item.lote}
                      onChange={(e) => updateRow(item.id, "lote", e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Vencimiento (opcional)</label>
                    <input
                      type="date"
                      value={item.fechaVencimiento}
                      onChange={(e) => updateRow(item.id, "fechaVencimiento", e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Causa</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Empaque dañado"
                      value={item.causa}
                      onChange={(e) => updateRow(item.id, "causa", e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Disposición Final</label>
                    <select
                      value={item.disposicionFinal}
                      onChange={(e) => updateRow(item.id, "disposicionFinal", e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                    >
                      {DISPOSICION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Observaciones (opcional)</label>
                  <textarea
                    rows={2}
                    value={item.observaciones}
                    onChange={(e) => updateRow(item.id, "observaciones", e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none resize-none"
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addRow}
              className="mt-2 flex items-center gap-1 text-sm font-medium text-rose-600 hover:text-rose-700 transition-colors px-2 py-1 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-md"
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
            className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-rose-500 outline-none transition-all resize-none"
          />
        </div>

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
            className="bg-rose-600 hover:bg-rose-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-sm shadow-rose-500/30 flex items-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Guardar Devoluciones
          </button>
        </div>
      </form>
    </div>
  );
}
