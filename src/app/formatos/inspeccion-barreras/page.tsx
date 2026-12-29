"use client";

import { ArrowLeft, Save, ShieldCheck, Loader2, AlertCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { DailyFormShift } from "@/lib/api";
import { useDailyFormSubmit } from "@/hooks/useDailyFormSubmit";
import { useAuth } from "@/components/auth/AuthProvider";

// SGC-AM-009-F2 (checklist semanal): orden y texto exactos del formato en
// papel — no reordenar ni reformular, son los ítems que BPM Consulting
// audita contra el documento físico.
const ELEMENTOS_INSPECCION = [
  "Puertas de acceso",
  "Estado de angeos o mallas de protección",
  "Ventanas o aberturas de ventilación",
  "Estado de paredes (grietas o fisuras)",
  "Estado de pisos y uniones piso-pared",
  "Espacios debajo o detrás de equipos",
  "Orden y limpieza en áreas de almacenamiento",
  "Estado de recipientes de residuos (con tapa y en buen estado)",
  "Condiciones estructurales generales de la planta",
];

interface ItemRow {
  elemento: string;
  conforme: boolean;
  accionCorrectiva: string;
}

function initialItems(): ItemRow[] {
  return ELEMENTOS_INSPECCION.map((elemento) => ({ elemento, conforme: true, accionCorrectiva: "" }));
}

export default function FormatoInspeccionBarreras() {
  const { user } = useAuth();
  const [items, setItems] = useState<ItemRow[]>(initialItems);
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [shift, setShift] = useState<DailyFormShift | "">("");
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
  } = useDailyFormSubmit("inspeccion_barreras");

  const updateItem = (index: number, field: "conforme" | "accionCorrectiva", value: boolean | string) => {
    setItems((rows) => rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlockedMessage(null);

    const blockedIndex = items.findIndex((row) => !row.conforme && !row.accionCorrectiva.trim());
    if (blockedIndex !== -1) {
      setBlockedMessage(
        `El ítem "${items[blockedIndex].elemento}" está marcado como No conforme: la acción correctiva es obligatoria antes de guardar.`,
      );
      return;
    }

    await submit({
      formDate,
      shift,
      observations,
      payload: {
        responsable,
        items: items.map((row) => ({
          elemento: row.elemento,
          conforme: row.conforme,
          accionCorrectiva: row.accionCorrectiva.trim() || undefined,
        })),
      },
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Link
        href="/formatos"
        className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-teal-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Volver a Formatos
      </Link>

      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <div className="bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400 p-2 rounded-xl">
              <ShieldCheck className="w-6 h-6" />
            </div>
            Inspección de Barreras e Instalaciones
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Inspección semanal de barreras físicas y estado locativo de la planta.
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
                className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none transition-all"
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
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Responsable</label>
            <input
              type="text"
              required
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Turno (opcional)</label>
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value as DailyFormShift | "")}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none transition-all"
            >
              <option value="">Sin especificar</option>
              <option value="manana">Mañana</option>
              <option value="tarde">Tarde</option>
              <option value="noche">Noche</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Checklist de Barreras e Instalaciones</h3>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => {
              const blocked = !item.conforme && !item.accionCorrectiva.trim();
              return (
                <div
                  key={item.elemento}
                  className={`border rounded-xl p-4 space-y-3 ${
                    blocked
                      ? "border-amber-400 dark:border-amber-600 bg-amber-50/50 dark:bg-amber-900/10"
                      : "border-border/50 bg-slate-50 dark:bg-slate-800/50"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-white">{item.elemento}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateItem(idx, "conforme", true)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          item.conforme
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        Conforme
                      </button>
                      <button
                        type="button"
                        onClick={() => updateItem(idx, "conforme", false)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          !item.conforme
                            ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        No conforme
                      </button>
                    </div>
                  </div>

                  {!item.conforme && (
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Acción correctiva (obligatoria)
                      </label>
                      <textarea
                        rows={2}
                        value={item.accionCorrectiva}
                        onChange={(e) => updateItem(idx, "accionCorrectiva", e.target.value)}
                        placeholder="Describe la acción correctiva tomada..."
                        className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none resize-none"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Observaciones (opcional)</label>
          <textarea
            rows={2}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            placeholder="Notas adicionales sobre el registro..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-teal-500 outline-none transition-all resize-none"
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
            className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-sm shadow-teal-500/30 flex items-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Guardar Inspección
          </button>
        </div>
      </form>
    </div>
  );
}
