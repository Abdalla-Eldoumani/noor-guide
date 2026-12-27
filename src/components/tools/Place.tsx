"use client";

import { useState, type ReactNode } from "react";
import { useSettings } from "@/hooks/useSettings";
import { LocationBar, LocationPrivacy } from "@/components/tools/LocationBar";
import { LocationPicker } from "@/components/tools/LocationPicker";
import type { GeoPosition } from "@/lib/geolocation";

// The same for every tool: ask for the place, then show the answer first and
// the place it's for under it.
export function Place({ children }: { children: (location: GeoPosition) => ReactNode }) {
  const { location, setLocation } = useSettings();
  const [editing, setEditing] = useState(false);

  if (!location || editing) {
    return (
      <div className="space-y-8">
        <LocationPicker
          onLocationSet={(place) => {
            setLocation(place);
            setEditing(false);
          }}
          onCancel={location ? () => setEditing(false) : undefined}
        />
        <LocationPrivacy />
      </div>
    );
  }

  return (
    <>
      {children(location)}
      <div className="mt-12 space-y-2">
        <LocationBar location={location} onChange={() => setEditing(true)} />
        <LocationPrivacy />
      </div>
    </>
  );
}
