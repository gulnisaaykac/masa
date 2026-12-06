
import { Injectable } from '@angular/core';
import * as pdfjsLib from 'pdfjs-dist';
pdfjsLib.GlobalWorkerOptions.workerSrc =
  new URL('assets/pdfjs/pdf.worker.min.mjs', document.baseURI).toString();

@Injectable({
  providedIn: 'root',
})
export class PdfReaderService {

  async extractText(file: Blob): Promise<string> {
    const data = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
      data,
    }).promise;

    let fullText = '';

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      const pageText = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ');

      fullText += pageText + '\n';
    }

    return fullText.trim();
  }
}
