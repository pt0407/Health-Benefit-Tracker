// Turns files added on the Documents page into something that can go in the PDF.
// Photos are redrawn as JPEG so any type the browser opens works, right side up.
const MAX_SIDE = 2000;

async function toJpg(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  return new Uint8Array(await blob.arrayBuffer());
}

export async function prepareAttachments(files) {
  const ready = [];
  const failed = [];
  for (const file of files) {
    try {
      const pdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      ready.push({ name: file.name, kind: pdf ? "pdf" : "jpg", bytes: pdf ? new Uint8Array(await file.arrayBuffer()) : await toJpg(file) });
    } catch {
      failed.push(file.name);
    }
  }
  return { ready, failed };
}
