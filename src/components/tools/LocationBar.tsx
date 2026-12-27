"use client";

import { useTranslations } from "next-intl";
import { formatCoordinates, type GeoPosition } from "@/lib/geolocation";

export function LocationBar({ location, onChange }: { location: GeoPosition; onChange: () => void }) {
  const t = useTranslations("location");
  return (
    <p className="flex flex-wrap items-center gap-x-4">
      <span>
        {t("current")} <bdi dir="ltr">{formatCoordinates(location)}</bdi>
      </span>
      <button type="button" onClick={onChange} className="action">
        {t("change")}
      </button>
    </p>
  );
}

// Where the location goes, on every page that asks for it.
export function LocationPrivacy() {
  const t = useTranslations("location");
  return (
    <p className="fine max-w-[41rem] text-soft">
      {t.rich("privacy", {
        host: (chunks) => (
          <span dir="ltr" lang="en">
            {chunks}
          </span>
        ),
      })}
    </p>
  );
}
