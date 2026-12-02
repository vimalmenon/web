# The admin dashboard, built from this monorepo and served by nginx in k8s.
#
# Build context is the repo root:
#   docker build -f apps/admin/Dockerfile --build-arg VITE_HESTIA_API_KEY=... -t admin .
#
# Only this workspace's dependencies are installed, so the image carries none of
# the Next.js apps.
FROM node:22-alpine AS builder

WORKDIR /repo

COPY package.json package-lock.json ./
COPY apps/admin/package.json apps/admin/

RUN npm ci --workspace @repo/admin --include-workspace-root=false --no-audit --no-fund

COPY apps/admin/ apps/admin/

# Baked into the bundle at build time, as the previous image did. The dashboard
# calls hestia.completeautomate.com cross-origin, so an ingress cannot inject the
# key unless the API first moves behind a non-colliding path prefix (the SPA owns
# /portfolio, /leads and /messages itself).
ARG VITE_HESTIA_API_KEY
ENV VITE_HESTIA_API_KEY=$VITE_HESTIA_API_KEY

RUN npm run build --workspace @repo/admin

FROM nginx:alpine

COPY apps/admin/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /repo/apps/admin/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
