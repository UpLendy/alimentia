"use client";

import { ArrowLeft, Save, Wrench, Plus, Trash2, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, type DailyFormShift, type Equipment } from "@/lib/api";
import { useDailyFormSubmit } from "@/hooks/useDailyFormSubmit";
import { useAuth } from "@/components/auth/AuthProvider";

type Tipo = "preventivo" | "correctivo";
type EquipoSource = "catalogo" | "otro";

interface MantenimientoRow {
  id: number;
  tipo: Tipo;
  equipoSource: EquipoSource;
  equipmentId: string;
  equipoLibre: string;
  descripcion: string;
  encargado: string;
  observaciones: string;
}

let nextRowId = 1;

function emptyRow(defaultEncargado: string): MantenimientoRow {
  return {
    id: nextRowId++,
    tipo: "preventivo",
    equipoSource: "catalogo",
    equipmentId: "",
    equipoLibre: "",
    descripcion: "",
    encargado: defaultEncargado,
    observaciones: "",
  };
}

export default function FormatoMantenimiento() {
  const { user } = useAuth();
  const [items, setItems] = useState<MantenimientoRow[]>([emptyRow(user?.fullName ?? "")]);
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [shift, setShift] = useState<DailyFormShift | "">("");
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
  } = useDailyFormSubmit("mantenimiento");

  // Catálogo de equipos por sede (igual que en /formatos/temperatura): el
  // equipo es opcional acá, por eso además se permite texto libre ("otro").
  const [equipmentOptions, setEquipmentOptions] = useState<Equipment[]>([]);
  const [equipmentError, setEquipmentError] = useState<string | null>(null);

  useEffect(() => {
    if (!sedeId) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await api.get<Equipment[]>("/equipment");
        if (!cancelled) {
          setEquipmentOptions(data.filter((eq) => eq.sedeId === sedeId));
          setEquipmentError(null);
        }
      } catch {
        if (!cancelled) setEquipmentError("No se pudo cargar el catálogo de equipos de esta sede.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sedeId]);

  const visibleEquipmentOptions = sedeId ? equipmentOptions : [];

  const updateRow = (id: number, field: keyof MantenimientoRow, value: string) => {
    setItems((rows) => rows.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const addRow = () => setItems((rows) => [...rows, emptyRow(user?.fullName ?? "")]);
  const removeRow = (id: number) => setItems((rows) => (rows.length > 1 ? rows.filter((row) => row.id !== id) : rows));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submit({
      formDate,
      shift,
      observations,
      payload: {
        items: items.map((row) => {
          if (row.equipoSource === "catalogo") {
            const equipoNombre = visibleEquipmentOptions.find((eq) => eq.id === row.equipmentId)?.name ?? "";
            return {
              tipo: row.tipo,
              equipmentId: row.equipmentId,
              equipo: equipoNombre,
              descripcion: row.descripcion,
              encargado: row.encargado,
              observaciones: row.observaciones || undefined,
            };
          }
          return {
            tipo: row.tipo,
            equipo: row.equipoLibre,
            descripcion: row.descripcion,
            encargado: row.encargado,
            observaciones: row.observaciones || undefined,
          };
        }),
      },
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Link
        href="/formatos"
        className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-yellow-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Volver a Formatos
      </Link>

      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <div className="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400 p-2 rounded-xl">
              <Wrench className="w-6 h-6" />
            </div>
            Mantenimiento de Equipos
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Mantenimiento preventivo y correctivo de equipos.
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-border/50 p-6 space-y-8">
        {sedesError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm font-medium">
            {sedesError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {showSedeSelector && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Sede</label>
              <select
                required
                value={sedeId}
                onChange={(e) => setSedeId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-yellow-500 outline-none transition-all"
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
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-yellow-500 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Turno (opcional)</label>
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value as DailyFormShift | "")}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-yellow-500 outline-none transition-all"
            >
              <option value="">Sin especificar</option>
              <option value="manana">Mañana</option>
              <option value="tarde">Tarde</option>
              <option value="noche">Noche</option>
            </select>
          </div>
        </div>

        {equipmentError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm font-medium">
            {equipmentError}
          </div>
        )}
        {sedeId && !equipmentError && visibleEquipmentOptions.length === 0 && (
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-400 px-4 py-3 rounded-xl text-sm">
            Esta sede no tiene equipos registrados en el catálogo. Puedes registrar el equipo como &quot;Otro (texto libre)&quot;.
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Mantenimientos Realizados</h3>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => (
              <div key={item.id} className="border border-border/50 bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Mantenimiento #{idx + 1}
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
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Tipo</label>
                    <select
                      value={item.tipo}
                      onChange={(e) => updateRow(item.id, "tipo", e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                    >
                      <option value="preventivo">Preventivo</option>
                      <option value="correctivo">Correctivo</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Origen del equipo</label>
                    <select
                      value={item.equipoSource}
                      onChange={(e) => updateRow(item.id, "equipoSource", e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                    >
                      <option value="catalogo">Catálogo de la sede</option>
                      <option value="otro">Otro (texto libre)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Equipo</label>
                    {item.equipoSource === "catalogo" ? (
                      <select
                        required
                        value={item.equipmentId}
                        onChange={(e) => updateRow(item.id, "equipmentId", e.target.value)}
                        disabled={!sedeId || visibleEquipmentOptions.length === 0}
                        className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none disabled:opacity-60"
                      >
                        <option value="" disabled>
                          {sedeId ? "Selecciona un equipo" : "Selecciona primero una sede"}
                        </option>
                        {visibleEquipmentOptions.map((eq) => (
                          <option key={eq.id} value={eq.id}>{eq.name}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        placeholder="Nombre del equipo"
                        value={item.equipoLibre}
                        onChange={(e) => updateRow(item.id, "equipoLibre", e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Descripción</label>
                    <textarea
                      rows={2}
                      required
                      value={item.descripcion}
                      onChange={(e) => updateRow(item.id, "descripcion", e.target.value)}
                      placeholder="Qué se hizo..."
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none resize-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Encargado</label>
                    <input
                      type="text"
                      required
                      value={item.encargado}
                      onChange={(e) => updateRow(item.id, "encargado", e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none"
                    />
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
              className="mt-2 flex items-center gap-1 text-sm font-medium text-yellow-600 hover:text-yellow-700 transition-colors px-2 py-1 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-md"
            >
              <Plus className="w-4 h-4" />
              Añadir Mantenimiento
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
            className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-yellow-500 outline-none transition-all resize-none"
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
            className="bg-yellow-600 hover:bg-yellow-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-sm shadow-yellow-500/30 flex items-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Guardar Mantenimientos
          </button>
        </div>
      </form>
    </div>
  );
}
