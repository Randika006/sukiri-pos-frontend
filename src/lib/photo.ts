const LONGEST_SIDE = 800

/** The address of an item's photo */
export function photoUrl(imageId: string): string {
  return `${import.meta.env.VITE_API_BASE_URL}/item-images/${imageId}`
}

/**
 * Makes a picture small enough to send and to show quickly. It accepts every format this browser can open.
 * Fails when the file is not such a picture.
 */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const picture = await createImageBitmap(file)
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(picture.width * scale))
  canvas.height = Math.max(1, Math.round(picture.height * scale))
  const context = canvas.getContext('2d')!
  // A JPEG cannot be see-through.
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((photo) => (photo ? resolve(photo) : reject(new Error('The picture is empty.'))), 'image/jpeg', 0.9),
  )
}
