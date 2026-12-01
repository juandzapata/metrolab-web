// Uso: swift unir.swift salida.pdf a.pdf b.pdf ...  →  une los PDF en orden
import PDFKit
let args = CommandLine.arguments
let out = PDFDocument()
for f in args[2...] {
  let d = PDFDocument(url: URL(fileURLWithPath: f))!
  for i in 0..<d.pageCount { out.insert(d.page(at: i)!, at: out.pageCount) }
}
out.write(to: URL(fileURLWithPath: args[1]))
