/** What goes between `**` is the most important of a sentence. */
export const Bold = ({ children }: { children: string }) =>
  children.split('**').map((piece, index) =>
    // The odd ones are between two of them.
    index % 2 === 1 ? <strong key={`${index}-${piece}`}>{piece}</strong> : piece,
  )
