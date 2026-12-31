export async function fieldPhoto(file) {
  if (file.size > 12000000) throw Error();
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas'),
    scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const jpeg = canvas.toDataURL('image/jpeg', 0.6);
  if (jpeg.length > 180000) throw Error();
  return jpeg;
}
