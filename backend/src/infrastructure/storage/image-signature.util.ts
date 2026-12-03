interface ImageType {
  mime: string;
  extension: string;
}

const SIGNATURES: Array<{ bytes: number[]; offset?: number; type: ImageType }> =
  [
    {
      bytes: [0xff, 0xd8, 0xff],
      type: { mime: 'image/jpeg', extension: 'jpg' },
    },
    {
      bytes: [0x89, 0x50, 0x4e, 0x47],
      type: { mime: 'image/png', extension: 'png' },
    },
    {
      bytes: [0x47, 0x49, 0x46, 0x38],
      type: { mime: 'image/gif', extension: 'gif' },
    },
    {
      bytes: [0x57, 0x45, 0x42, 0x50],
      offset: 8,
      type: { mime: 'image/webp', extension: 'webp' },
    },
  ];

export function detectImageType(buffer: Buffer): ImageType | null {
  const match = SIGNATURES.find(({ bytes, offset = 0 }) =>
    bytes.every((byte, i) => buffer[offset + i] === byte),
  );
  return match?.type ?? null;
}
