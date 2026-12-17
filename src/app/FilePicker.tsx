import { useCallback, useState, type ReactNode } from 'react'

/** Botão de escolher arquivo + área de arrastar. Lê os bytes só no navegador. */
export function FilePicker({
  onFile,
  accept = '.pdf,.csv,application/pdf,text/csv',
  children,
  className,
  overClassName,
}: {
  onFile: (bytes: Uint8Array, name: string) => void
  accept?: string
  children: (open: () => void) => ReactNode
  className?: string
  overClassName?: string
}) {
  // Elemento guardado em estado (callback ref), para que `open` não leia ref durante o render.
  const [input, setInput] = useState<HTMLInputElement | null>(null)
  const [over, setOver] = useState(false)
  const open = useCallback(() => input?.click(), [input])

  const read = async (file: File | undefined) => {
    if (!file) return
    onFile(new Uint8Array(await file.arrayBuffer()), file.name)
  }

  return (
    <div
      className={`${className ?? ''}${over && overClassName ? ` ${overClassName}` : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        void read(e.dataTransfer.files[0])
      }}
    >
      <input
        ref={setInput}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {children(open)}
    </div>
  )
}
