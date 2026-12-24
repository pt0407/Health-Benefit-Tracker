// Reads the text of a photo or PDF inside this browser. Nothing is sent anywhere: the
// reading program and its English data come from Civis's own site, never a third party.
// This module is loaded only when someone adds a file, because those parts are large.
import * as pdfjs from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import jbig2Url from "pdfjs-dist/wasm/jbig2.wasm?url";
import openjpegUrl from "pdfjs-dist/wasm/openjpeg.wasm?url";
import { createWorker } from "tesseract.js";
import ocrWorkerUrl from "tesseract.js/dist/worker.min.js?url";
import ocrCoreUrl from "tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url";
import englishUrl from "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

// Decoders for the two picture formats office scanners put inside PDFs.
const DECODERS = { "jbig2.wasm": jbig2Url, "openjpeg.wasm": openjpegUrl };
class DecoderFactory {
  async fetch({ filename }) {
    const url = DECODERS[filename];
    if (!url) throw new Error(`Not bundled: ${filename}`);
    return new Uint8Array(await (await fetch(url)).arrayBuffer());
  }
}

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_PAGES = 4;
const MAX_SIDE = 2400; // pixels: enough to read small print without running a phone out of memory
const absolute = (url) => new URL(url, window.location.href).href;

class UnreadableFileError extends Error {
  constructor(message) {
    super(message);
    this.userMessage = message;
  }
}

let ocr = null;
function getOcr() {
  ocr ??= new Promise((resolve, reject) => {
    createWorker("eng", 1, {
      workerPath: absolute(ocrWorkerUrl),
      corePath: absolute(ocrCoreUrl),
      // tesseract adds "/eng.traineddata.gz" to this. The # makes that part a fragment, so
      // the file we bundled under its own name is the one that loads.
      langPath: `${absolute(englishUrl)}#`,
      workerBlobURL: false,
      cacheMethod: "none",
      errorHandler: reject, // without this a failed start never settles
    }).then(resolve, reject);
  }).catch((e) => {
    ocr = null; // let the next file try again
    throw e;
  });
  return ocr;
}

async function recognize(canvas) {
  const worker = await getOcr();
  const { data } = await worker.recognize(canvas);
  return { text: data.text, confidence: data.confidence };
}

function drawScaled(source, width, height) {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function readPdf(file) {
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), BinaryDataFactory: DecoderFactory });
  let pdf;
  try {
    pdf = await task.promise;
  } catch {
    throw new UnreadableFileError("We couldn't open this PDF. If it has a password, save a copy without one.");
  }
  try {
    const parts = [];
    for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES); n += 1) {
      const page = await pdf.getPage(n);
      const text = (await page.getTextContent()).items.map((i) => i.str).join(" ");
      if (text.replace(/\s/g, "").length > 40) {
        parts.push({ text, confidence: 100 });
        continue;
      }
      // A scan: no text inside, so read the picture of the page.
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(3, MAX_SIDE / Math.max(base.width, base.height)) });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvas, viewport }).promise;
      parts.push(await recognize(canvas));
    }
    return {
      text: parts.map((p) => p.text).join("\n"),
      confidence: Math.max(...parts.map((p) => p.confidence)),
    };
  } finally {
    task.destroy();
  }
}

export async function readDocument(file) {
  if (file.size > MAX_BYTES) throw new UnreadableFileError("This file is over 20 MB. Try a smaller photo.");
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return readPdf(file);
  let bitmap;
  try {
    bitmap = await createImageBitmap(file); // applies the photo's rotation
  } catch {
    throw new UnreadableFileError("We can't open this kind of file. Use a JPG or PNG photo, or a PDF.");
  }
  const canvas = drawScaled(bitmap, bitmap.width, bitmap.height);
  bitmap.close();
  return recognize(canvas);
}
