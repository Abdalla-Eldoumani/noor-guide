// What has to be ready before wudu or the prayer.
export function Before({ heading, items }: { heading: string; items: string[] }) {
  return (
    <section id="before" aria-labelledby="before-heading" className="scroll-mt-8">
      <h2 id="before-heading" className="text-head">
        {heading}
      </h2>
      <ul className="mt-6 list-disc space-y-3 ps-6">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
