import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";

export const alt = "Noor Guide";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const asset = (file: string) => readFile(path.join(process.cwd(), "src", file));

// Satori lays out with flexbox only: every element with more than one child
// needs `display: flex`, or the render throws and the response is empty. It
// also cannot shape Arabic, so the Arabic site shares the English card.
export default async function OgImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const textLocale = locale === "ar" ? routing.defaultLocale : locale;
  const tSite = await getTranslations({ locale: textLocale, namespace: "site" });
  const tHome = await getTranslations({ locale: textLocale, namespace: "home" });
  const [wall, proza] = await Promise.all([asset("assets/share-wall.jpg"), asset("fonts/proza-semibold.woff")]);

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", fontFamily: "Proza", color: "#15171b" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/jpeg;base64,${wall.toString("base64")}`}
          width={size.width}
          height={size.height}
          alt=""
          style={{ position: "absolute", inset: 0 }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 796,
            padding: "60px 0 60px 72px",
          }}
        >
          <div style={{ display: "flex", fontSize: 36 }}>{tSite("name")}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 62, lineHeight: 1.14 }}>{tHome("title")}</div>
            <div style={{ display: "flex", marginTop: 26, fontSize: 27 }}>{tHome("subline")}</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Proza", data: proza, weight: 600, style: "normal" }] },
  );
}
