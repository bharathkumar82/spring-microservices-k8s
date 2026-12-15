import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `npm run dev`: /api/* is proxied to the gateway, which must be reachable on
// localhost:8080 (e.g. `make minikube-gateway`). In the cluster, nginx does the
// same proxying (see nginx.conf), so the app always calls same-origin /api.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
