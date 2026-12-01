// Uso: swift paginas.swift archivo.pdf  →  imprime "id<TAB>página" por cada marcador @@id@@ (página 1 = primera del PDF)
import PDFKit
let d = PDFDocument(url: URL(fileURLWithPath: CommandLine.arguments[1]))!
let rx = try! NSRegularExpression(pattern: "@@\\s*([a-z0-9-]+)\\s*@@")
for i in 0..<d.pageCount {
  let s = d.page(at: i)!.string ?? ""
  for m in rx.matches(in: s, range: NSRange(s.startIndex..., in: s)) {
    print("\(String(s[Range(m.range(at: 1), in: s)!]))\t\(i + 1)")
  }
}
