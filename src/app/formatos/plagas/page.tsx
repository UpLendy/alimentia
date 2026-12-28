"use client";

import { useState } from "react";
import { Bug, ArrowLeft, Save, Info, Loader2, AlertCircle, CheckCircle2, MapPin, AlertTriangle } from "lucide-react";
import Link from "next/link";
import type { DailyFormShift } from "@/lib/api";
import { useDailyFormSubmit } from "@/hooks/useDailyFormSubmit";
import { useZones } from "@/hooks/useZones";
import { useAuth } from "@/components/auth/AuthProvider";

type PestLevel = "A" | "O" | "E";
type PestType = "cucaracha" | "mosca" | "hormiga" | "roedor" | "otro";

// A = ausencia, O = observó (indicio, sin evidencia física), E = evidencia
// física (ej. excremento/cadáver) — mismos niveles que el backend.
const PEST_LEVEL_LABEL: Record<PestLevel, string> = { A: "Ausencia", O: "Observó", E: "Evidencia" };

const PEST_TYPES: { key: PestType; label: string }[] = [
  { key: "cucaracha", label: "Cucaracha" },
  { key: "mosca", label: "Mosca" },
  { key: "hormiga", label: "Hormiga" },
  { key: "roedor", label: "Roedor" },
  { key: "otro", label: "Otro" },
];

interface ZoneState {
  niveles: Record<PestType, PestLevel>;
  cantidades: Record<PestType, string>;
  accionCorrectiva: string;
}

function defaultZoneState(): ZoneState {
  return {
    niveles: { cucaracha: "A", mosca: "A", hormiga: "A", roedor: "A", otro: "A" },
    cantidades: { cucaracha: "", mosca: "", hormiga: "", roedor: "", otro: "" },
    accionCorrectiva: "",
  };
}

function needsAccionCorrectiva(zs: ZoneState): boolean {
  return PEST_TYPES.some((pt) => zs.niveles[pt.key] === "O" || zs.niveles[pt.key] === "E");
}

function accionBlocked(zs: ZoneState): boolean {
  return needsAccionCorrectiva(zs) && !zs.accionCorrectiva.trim();
}

export default function FormatoPlagas() {
  const { user } = useAuth();
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [shift, setShift] = useState<DailyFormShift | "">("");
  const [responsable, setResponsable] = useState(() => user?.fullName ?? "");
  const [zoneState, setZoneState] = useState<Record<string, ZoneState>>({});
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
  } = useDailyFormSubmit("plagas");

  const { zones, zonesLoading, zonesError } = useZones(sedeId);

  const getZoneState = (zoneName: string): ZoneState => zoneState[zoneName] ?? defaultZoneState();

  const updateNivel = (zoneName: string, pestType: PestType, nivel: PestLevel) => {
    setZoneState((prev) => {
      const current = prev[zoneName] ?? defaultZoneState();
      return {
        ...prev,
        [zoneName]: {
          ...current,
          niveles: { ...current.niveles, [pestType]: nivel },
          cantidades: nivel === "A" ? { ...current.cantidades, [pestType]: "" } : current.cantidades,
        },
      };
    });
  };

  const updateCantidad = (zoneName: string, pestType: PestType, cantidad: string) => {
    setZoneState((prev) => {
      const current = prev[zoneName] ?? defaultZoneState();
      return { ...prev, [zoneName]: { ...current, cantidades: { ...current.cantidades, [pestType]: cantidad } } };
    });
  };

  const updateAccionCorrectiva = (zoneName: string, value: string) => {
    setZoneState((prev) => {
      const current = prev[zoneName] ?? defaultZoneState();
      return { ...prev, [zoneName]: { ...current, accionCorrectiva: value } };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlockedMessage(null);

    const blockedZone = zones.find((zone) => accionBlocked(getZoneState(zone.name)));
    if (blockedZone) {
      setBlockedMessage(
        `La zona "${blockedZone.name}" tiene un hallazgo con nivel "Observó" o "Evidencia": registra la acción correctiva antes de guardar.`,
      );
      return;
    }

    await submit({
      formDate,
      shift,
      observations,
      payload: {
        responsable: responsable || undefined,
        areas: zones.map((zone) => {
          const zs = getZoneState(zone.name);
          const hallazgos = PEST_TYPES.map((pt) => ({
            tipo: pt.key,
            nivel: zs.niveles[pt.key],
            cantidad: zs.cantidades[pt.key] ? Number(zs.cantidades[pt.key]) : undefined,
          }));
          return {
            area: zone.name,
            evidencia: hallazgos.some((h) => h.nivel !== "A"),
            hallazgos,
            accionCorrectiva: zs.accionCorrectiva || undefined,
          };
        }),
      },
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Link
        href="/formatos"
        className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-emerald-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Volver a Formatos
      </Link>

      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <div className="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 p-2 rounded-xl">
              <Bug className="w-6 h-6" />
            </div>
            Control de Plagas
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Inspección visual diaria de las áreas de trabajo para garantizar la ausencia de plagas.
          </p>
        </div>
      </header>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 rounded-xl flex gap-3 text-blue-800 dark:text-blue-300">
        <Info className="w-5 h-5 shrink-0 mt-0.5" />
        <p className="text-sm">
          Por cada zona, registra el nivel por tipo de plaga: Ausencia, Observó (indicio) o Evidencia (física). Si
          algún tipo queda en Observó o Evidencia, la acción correctiva es obligatoria.
        </p>
      </div>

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
                className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              >
                <option value="" disabled>Selecciona una sede</option>
                {sedes?.map((sede) => (
                  <option key={sede.id} value={sede.id}>{sede.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Fecha de Inspección</label>
            <input
              type="date"
              required
              value={formDate}
              onChange={(e) => setFormDate(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Turno (opcional)</label>
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value as DailyFormShift | "")}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            >
              <option value="">Sin especificar</option>
              <option value="manana">Mañana</option>
              <option value="tarde">Tarde</option>
              <option value="noche">Noche</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Responsable</label>
            <input
              type="text"
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-border pb-2">Lista de Chequeo de Áreas</h3>

          {!sedeId && (
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-border rounded-xl px-4 py-6 text-sm text-slate-500 dark:text-slate-400 text-center">
              Selecciona una sede para ver sus zonas.
            </div>
          )}

          {sedeId && zonesLoading && (
            <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Cargando zonas...
            </div>
          )}

          {sedeId && !zonesLoading && zonesError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {zonesError}
            </div>
          )}

          {sedeId && !zonesLoading && !zonesError && zones.length === 0 && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-400 px-4 py-6 rounded-xl text-sm font-medium text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                <MapPin className="w-4 h-4 shrink-0" />
                Esta sede todavía no tiene zonas creadas, agrégalas primero en Configuración.
              </div>
              <Link href="/settings" className="inline-block text-emerald-600 dark:text-emerald-400 hover:underline font-semibold">
                Ir a Configuración
              </Link>
            </div>
          )}

          {sedeId && !zonesLoading && !zonesError && zones.length > 0 && (
            <div className="space-y-4">
              {zones.map((zone) => {
                const zs = getZoneState(zone.name);
                const blocked = accionBlocked(zs);
                return (
                  <div
                    key={zone.id}
                    className={`p-4 rounded-xl border space-y-4 ${
                      blocked ? "border-amber-400 dark:border-amber-600 bg-amber-50/50 dark:bg-amber-900/10" : "border-border/50 bg-slate-50 dark:bg-slate-800/50"
                    }`}
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      {zone.name}
                    </span>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm min-w-[560px]">
                        <thead>
                          <tr className="text-xs text-slate-500 dark:text-slate-400">
                            <th className="text-left font-medium pb-1">Tipo de plaga</th>
                            <th className="text-left font-medium pb-1">Nivel</th>
                            <th className="text-left font-medium pb-1">Cantidad</th>
                          </tr>
                        </thead>
                        <tbody>
                          {PEST_TYPES.map((pt) => {
                            const nivel = zs.niveles[pt.key];
                            return (
                              <tr key={pt.key} className="border-t border-border/50">
                                <td className="py-1.5 pr-3 text-slate-700 dark:text-slate-300">{pt.label}</td>
                                <td className="py-1.5 pr-3">
                                  <select
                                    value={nivel}
                                    onChange={(e) => updateNivel(zone.name, pt.key, e.target.value as PestLevel)}
                                    className={`border border-border rounded px-2 py-1 text-xs outline-none font-medium ${
                                      nivel === "A"
                                        ? "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                                        : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400"
                                    }`}
                                  >
                                    {(Object.keys(PEST_LEVEL_LABEL) as PestLevel[]).map((lvl) => (
                                      <option key={lvl} value={lvl}>{PEST_LEVEL_LABEL[lvl]}</option>
                                    ))}
                                  </select>
                                </td>
                                <td className="py-1.5">
                                  <input
                                    type="number"
                                    min="0"
                                    disabled={nivel === "A"}
                                    value={zs.cantidades[pt.key]}
                                    onChange={(e) => updateCantidad(zone.name, pt.key, e.target.value)}
                                    placeholder="—"
                                    className="w-20 border border-border rounded px-2 py-1 text-xs outline-none bg-white dark:bg-slate-900 disabled:opacity-40 disabled:cursor-not-allowed"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {needsAccionCorrectiva(zs) && (
                      <div className="bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-400 px-3 py-2 rounded-lg text-xs font-medium flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        Hay un hallazgo en &quot;Observó&quot; o &quot;Evidencia&quot;: la acción correctiva es obligatoria.
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Acción correctiva {needsAccionCorrectiva(zs) && "(requerida)"}
                      </label>
                      <textarea
                        rows={2}
                        value={zs.accionCorrectiva}
                        onChange={(e) => updateAccionCorrectiva(zone.name, e.target.value)}
                        placeholder="Describe la acción tomada..."
                        className="w-full bg-white dark:bg-slate-900 border border-border rounded px-2 py-1.5 text-sm outline-none resize-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Observaciones (opcional)</label>
          <textarea
            rows={3}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            placeholder="Notas adicionales sobre el registro..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-border rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition-all resize-none"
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
            disabled={isSubmitting || zones.length === 0}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-sm shadow-emerald-500/30 flex items-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Guardar Registro
          </button>
        </div>
      </form>
    </div>
  );
}
