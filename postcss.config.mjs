import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default {
  plugins: {
    '@tailwindcss/postcss': {
      base: resolve(__dirname),
    },
  },
};
