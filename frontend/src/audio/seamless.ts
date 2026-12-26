/** Blends the last `overlap` samples into the first, so the shorter result repeats with no gap or click. */
export function seamless(input: Float32Array, overlap: number): Float32Array<ArrayBuffer> {
  const length = input.length - overlap
  const output = new Float32Array(length)
  output.set(input.subarray(0, length))
  for (let i = 0; i < overlap; i++) {
    const angle = (i / overlap) * (Math.PI / 2)
    output[i] = input[i] * Math.sin(angle) + input[length + i] * Math.cos(angle)
  }
  return output
}
