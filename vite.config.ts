import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
// @ts-expect-error plain ESM helper without type declarations
import { revisionPlugin } from "./scripts/release/revision-plugin.mjs";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    allowedHosts: ['6429aca1-fa6f-43b9-a01e-47aa8c8338eb.lovableproject.com'],
    watch: {
      usePolling: true,
      interval: 1000,
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**']
    }
  },
  plugins: [
    react(),
    // Serves /revision.json (commit id only) so QA can confirm which commit it is looking at.
    revisionPlugin(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  esbuild: {
    target: 'es2020'
  },
  build: {
    target: 'es2020',
    sourcemap: true,
    rollupOptions: {
      external: (id) => {
        return id.includes('__tests__') || id.includes('.test.') || id.includes('.spec.');
      }
    }
  }
}));
