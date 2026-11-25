/// <reference types="vite/client" />

declare module 'virtual:available-assets' {
  /** Processed image files present in `public/assets/`, mapped to their modification time. */
  const files: Readonly<Record<string, number>>;
  export default files;
}
