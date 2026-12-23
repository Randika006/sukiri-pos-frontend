/** A ticket or bill as it looks on paper */
export function PrintedText({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border bg-white p-4 font-mono text-xs leading-relaxed text-black">
      {children}
    </pre>
  )
}
