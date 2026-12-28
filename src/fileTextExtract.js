import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf'
import pdfjsWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl

async function extractPdfText(arrayBuffer) {
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  let fullText = ''
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const content = await page.getTextContent()
    // Matn bo'laklarini Y-koordinata bo'yicha qatorlarga guruhlaymiz,
    // chunki PDF o'z-o'zidan qator uzilishini saqlamaydi.
    let lastY = null
    let line = []
    const lines = []
    for (const item of content.items) {
      const y = item.transform[5]
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        lines.push(line.join(' '))
        line = []
      }
      line.push(item.str)
      lastY = y
    }
    if (line.length) lines.push(line.join(' '))
    fullText += lines.join('\n') + '\n\n'
  }
  return fullText
}

async function extractDocxText(arrayBuffer) {
  const mammoth = await import('mammoth')
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result.value
}

export async function extractTextFromFile(file) {
  const name = file.name.toLowerCase()
  if (name.endsWith('.txt')) {
    return await file.text()
  }
  if (name.endsWith('.pdf')) {
    const buf = await file.arrayBuffer()
    return await extractPdfText(buf)
  }
  if (name.endsWith('.docx')) {
    const buf = await file.arrayBuffer()
    return await extractDocxText(buf)
  }
  if (name.endsWith('.doc')) {
    throw new Error("Eski .doc formati qo'llab-quvvatlanmaydi. Faylni Word'da ochib, '.docx' qilib qayta saqlang.")
  }
  throw new Error("Fayl turi tanilmadi. Faqat .txt, .docx yoki .pdf fayl yuklang.")
}
