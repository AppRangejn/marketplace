export const PRODUCT_IMAGE_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <rect width="400" height="400" fill="#EEF1F6"/>
      <g fill="none" stroke="#B4BDCC" stroke-width="10" stroke-linejoin="round">
        <rect x="120" y="130" width="160" height="140" rx="12"/>
        <circle cx="170" cy="180" r="16"/>
        <path d="M130 255l50-50 35 35 25-25 40 40"/>
      </g>
    </svg>`,
  );

export const productImage = (url: string | null | undefined) =>
  url || PRODUCT_IMAGE_PLACEHOLDER;
