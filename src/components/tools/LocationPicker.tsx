"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { useGeolocation } from "@/hooks/useGeolocation";
import { parseCoordinates, type GeoErrorCode, type GeoPosition } from "@/lib/geolocation";

const ERROR_KEYS: Record<GeoErrorCode, string> = {
  PERMISSION_DENIED: "errorPermissionDenied",
  POSITION_UNAVAILABLE: "errorUnavailable",
  TIMEOUT: "errorTimeout",
  NOT_SUPPORTED: "errorUnsupported",
};

interface LocationPickerProps {
  onLocationSet: (location: GeoPosition) => void;
  // Offered when a location is already saved and the reader is changing it.
  onCancel?: () => void;
}

export function LocationPicker({ onLocationSet, onCancel }: LocationPickerProps) {
  const t = useTranslations("location");
  const { loading, error, requestLocation } = useGeolocation(onLocationSet);
  const [manual, setManual] = useState("");
  const [invalid, setInvalid] = useState(false);
  const inputId = useId();
  const helpId = useId();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = parseCoordinates(manual);
    setInvalid(!parsed);
    if (parsed) onLocationSet(parsed);
  };

  return (
    <div className="max-w-[41rem] space-y-8">
      <h2 className="text-head">{t("setHeading")}</h2>

      <div className="space-y-3">
        <button type="button" onClick={requestLocation} disabled={loading} className="button">
          {loading ? t("detecting") : t("useMyLocation")}
        </button>
        {error && (
          <p role="alert" className="font-semibold">
            {t(ERROR_KEYS[error])}
          </p>
        )}
      </div>

      <form onSubmit={submit} noValidate>
        <label htmlFor={inputId}>{t("manualLabel")}</label>
        <div className="mt-2 flex gap-3">
          <input
            id={inputId}
            type="text"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            aria-invalid={invalid}
            aria-describedby={helpId}
            className="field min-w-0 flex-1"
          />
          <button type="submit" className="button shrink-0">
            {t("set")}
          </button>
        </div>
        <p id={helpId} role={invalid ? "alert" : undefined} className={`mt-2 text-small ${invalid ? "font-semibold" : "text-soft"}`}>
          {invalid ? t("manualInvalid") : t("manualHelp")}
        </p>
      </form>

      {onCancel && (
        <button type="button" onClick={onCancel} className="action">
          {t("cancel")}
        </button>
      )}
    </div>
  );
}
