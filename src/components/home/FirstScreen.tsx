import type { ReactNode } from "react";
import { LightNow } from "@/components/wall/LightNow";
import { Wall, wallSet } from "@/components/wall/Wall";
import { hourNow } from "@/lib/hour-now";
import { HOURS } from "@/lib/hours";
import { STORAGE_KEYS } from "@/lib/storage";

const PICTURES = Object.fromEntries(HOURS.map((hour) => [hour, [wallSet(hour, "tall", "avif"), wallSet(hour, "wide", "avif")]]));

// Runs while the page is still being read, before anything is painted: sets the
// hour, so the wall never changes under the reader's eyes, and asks for that
// one picture straight away.
const SET_HOUR = `(function(){try{
var place=null;try{place=(JSON.parse(localStorage.getItem("${STORAGE_KEYS.settings}"))||{}).location}catch(e){}
var hour=(${hourNow.toString()})(new Date(),Intl.DateTimeFormat().resolvedOptions().timeZone,place);
document.documentElement.dataset.now=hour;
(${JSON.stringify(PICTURES)})[hour].forEach(function(set,i){var l=document.createElement("link");l.rel="preload";l.as="image";l.type="image/avif";l.media=i?"(min-aspect-ratio: 1/1)":"(max-aspect-ratio: 1/1)";l.imageSrcset=set;l.imageSizes="100vw";l.fetchPriority="high";document.head.append(l)})
}catch(e){}})()`;

// The wall as it is outside right now. All nine are here, and the browser only
// fetches the one that's shown.
export function FirstScreen({ children }: { children: ReactNode }) {
  return (
    <div className="first" data-hour="now">
      <script dangerouslySetInnerHTML={{ __html: SET_HOUR }} />
      <LightNow />
      {HOURS.map((hour) => (
        <div key={hour} data-when={hour}>
          <Wall hour={hour} frame="wide" sizes="100vw" uprightSizes="100vw" />
        </div>
      ))}
      <div className="frame">
        <div className="first-words">{children}</div>
      </div>
    </div>
  );
}
