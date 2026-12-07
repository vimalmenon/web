# The admin dashboard, built from this monorepo and served by nginx in k8s.
#
# Build context is the repo root, and it takes no secret:
#   docker build -f apps/admin/Dockerfile -t admin .
#
# Only this workspace's dependencies are installed, so the image carries none of
# the Next.js apps.
FROM node:22-alpine AS builder

WORKDIR /repo

COPY package.json package-lock.json ./
COPY apps/admin/package.json apps/admin/

RUN npm ci --workspace @repo/admin --include-workspace-root=false --no-audit --no-fund

COPY apps/admin/ apps/admin/

# Cognito configuration is public SPA metadata, supplied at image-build time.
ARG VITE_COGNITO_USER_POOL_ID
ARG VITE_COGNITO_USER_POOL_CLIENT_ID
ARG VITE_COGNITO_DOMAIN

# No build-time secret. The Hestia API key is injected at runtime by the nginx
# config rendered from nginx.conf.template, so it never reaches the bundle and the
# image can be published without leaking anything.
RUN npm run build --workspace @repo/admin

FROM nginx:alpine

# The nginx image renders /etc/nginx/templates/*.template into conf.d at start,
# substituting environment variables (HESTIA_API_KEY, HESTIA_UPSTREAM).
COPY apps/admin/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /repo/apps/admin/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
