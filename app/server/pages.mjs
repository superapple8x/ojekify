import { PDFDocument } from 'pdf-lib'

// Parse untrusted documents outside the HTTP process.
const chunks = []
for await (const chunk of process.stdin) chunks.push(chunk)
const document = await PDFDocument.load(Buffer.concat(chunks), { throwOnInvalidObject: true })
process.stdout.write(String(document.getPages().length))
