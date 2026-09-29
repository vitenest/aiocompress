import { PDFDocument } from 'pdf-lib';
import fs from 'fs';

export async function processPdf(inputPath: string, outputPath: string, settings: any) {
  // Read PDF
  const pdfBytes = fs.readFileSync(inputPath);
  
  // Load the document (this drops unreferenced objects and rebuilds the PDF tree)
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });

  // Basic metadata stripping to save a tiny bit of space
  if (!settings.advanced?.keepMetadata) {
    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setKeywords([]);
    pdfDoc.setProducer('AIOCompress');
    pdfDoc.setCreator('AIOCompress');
  }

  // Save with useObjectStreams to compress the structural overhead of the PDF
  const savedPdf = await pdfDoc.save({ useObjectStreams: true });
  
  fs.writeFileSync(outputPath, savedPdf);
  
  return outputPath;
}
