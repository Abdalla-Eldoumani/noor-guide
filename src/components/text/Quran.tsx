// The Qur'an in the letters of the mushaf. What's seen is spelled for that
// font; what's heard or found by a search is the stored text.
export function Quran({ drawn, text, className = "" }: { drawn: string; text: string; className?: string }) {
  return (
    <p lang="ar" dir="rtl" className={`quran ${className}`}>
      <span aria-hidden="true">{drawn}</span>
      <span className="sr-only select-none">{text}</span>
    </p>
  );
}
