import { MinusIcon, PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import {
  copyCode,
  endingNumber,
  isCopyCode,
  isVersionCode,
  versionCode,
  type VersionChoice,
} from "@/lib/nomenclature"

type Mode = "keep" | "none" | "version" | "copy"

const MODES: [Mode, string][] = [
  ["keep", "Actual"],
  ["none", "Vacío"],
  ["version", "Versión"],
  ["copy", "Copia"],
]

function modeOf(choice: VersionChoice): Mode {
  if (choice === "keep" || choice === "none") return choice
  return choice === "next-copy" || isCopyCode(choice) ? "copy" : "version"
}

/** Lo primero que se propone al pulsar Versión o Copia: lo que ya trae, o 01 */
function startOf(mode: Mode, current: string): VersionChoice {
  if (mode === "version") return isVersionCode(current) ? current : versionCode(1)
  if (mode === "copy") return isCopyCode(current) ? current : copyCode(1)
  return mode
}

/** Número con − y + (01 a 99) */
function Stepper({
  mode,
  value,
  onChange,
  label,
}: {
  mode: "version" | "copy"
  value: VersionChoice
  onChange: (v: VersionChoice) => void
  label: string
}) {
  const make = mode === "version" ? versionCode : copyCode
  const n = endingNumber(value)
  return (
    <div className="flex h-8 w-fit shrink-0 items-center rounded-lg border border-input bg-white">
      <button
        type="button"
        onClick={() => onChange(make(n - 1))}
        disabled={n <= 1}
        aria-label={`Bajar ${label}`}
        className="grid h-full w-8 place-items-center rounded-l-lg hover:bg-muted disabled:opacity-40"
      >
        <MinusIcon className="size-3.5" />
      </button>
      <span className="min-w-16 px-1 text-center font-mono text-xs font-semibold" aria-live="polite">
        {n ? value : "—"}
      </span>
      <button
        type="button"
        onClick={() => onChange(make(n + 1))}
        disabled={n >= 99}
        aria-label={`Subir ${label}`}
        className="grid h-full w-8 place-items-center rounded-r-lg hover:bg-muted disabled:opacity-40"
      >
        <PlusIcon className="size-3.5" />
      </button>
    </div>
  )
}

/** Controles generales: Actual, Vacío, Versión o Copia */
export function EndingPicker({
  value,
  onChange,
  current,
  count,
}: {
  value: VersionChoice
  onChange: (v: VersionChoice) => void
  /** Final que trae el primer archivo seleccionado */
  current: string
  count: number
}) {
  const mode = modeOf(value)
  const next = mode === "version" ? "next-version" : "next-copy"
  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-[3px]">
        {MODES.map(([m, label]) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => mode !== m && onChange(startOf(m, count === 1 ? current : ""))}
            className={cn(
              "h-7 rounded-md text-xs font-medium transition-colors",
              mode === m ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {(mode === "version" || mode === "copy") && (
        <div className="flex flex-wrap items-center gap-2">
          <Stepper mode={mode} value={value} onChange={onChange} label={mode === "version" ? "versión" : "copia"} />
          {mode === "version" && (
            <Button
              type="button"
              size="sm"
              variant={value === "FINAL" ? "default" : "outline"}
              aria-pressed={value === "FINAL"}
              onClick={() => onChange("FINAL")}
            >
              FINAL
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant={value === next ? "default" : "outline"}
            aria-pressed={value === next}
            onClick={() => onChange(next)}
          >
            Siguiente
          </Button>
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">
        {mode === "keep"
          ? "Se deja la versión o copia que ya tenga, o nada si no tiene."
          : mode === "none"
            ? "El nombre termina en la descripción; se quita la versión o copia que tenga."
            : value.startsWith("next")
              ? `${count > 1 ? "Cada archivo sube" : "Sube"} uno desde su propio número.`
              : mode === "version"
                ? "Reemplaza la versión o copia que tenga."
                : "Reemplaza la versión o copia que tenga. Si ese número ya existe, usa el siguiente libre."}
      </p>
    </div>
  )
}

const SAME = "general"
const FILE_ITEMS: Record<string, string> = {
  [SAME]: "Igual que arriba",
  keep: "Actual",
  none: "Vacío",
  version: "Versión",
  copy: "Copia",
  FINAL: "FINAL",
}

/** Versión compacta para un solo archivo, en la vista previa */
export function FileEndingPicker({
  value,
  onChange,
  current,
  fileName,
}: {
  /** undefined = igual que la opción general */
  value: VersionChoice | undefined
  onChange: (v: VersionChoice | undefined) => void
  current: string
  fileName: string
}) {
  const selected = value === undefined ? SAME : value === "FINAL" ? "FINAL" : modeOf(value)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        items={FILE_ITEMS}
        value={selected}
        onValueChange={(v) => {
          if (!v || v === SAME) return onChange(undefined)
          if (v === "FINAL") return onChange("FINAL")
          // "Versión" en un archivo FINAL empieza en v01: FINAL es otra opción de la lista
          onChange(startOf(v as Mode, current === "FINAL" ? "" : current))
        }}
      >
        <SelectTrigger size="sm" className="min-w-32 bg-white text-xs" aria-label={`Versión o copia de ${fileName}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(FILE_ITEMS).map(([v, l]) => (
            <SelectItem key={v} value={v}>
              {l}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {value !== undefined && (selected === "version" || selected === "copy") && (
        <Stepper
          mode={selected}
          value={value}
          onChange={onChange}
          label={`${selected === "version" ? "versión" : "copia"} de ${fileName}`}
        />
      )}
    </div>
  )
}
