// oxlint-disable-next-line import/default -- Vite gives the address of the file.
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

/** The program that reads a PDF apart. It is only downloaded when there is one to read. */
export const pdfWorker = worker
