# Complete Automate preview image (home.completeautomate.com), built from this
# monorepo and served by nginx in the homelab k3s cluster.
#
# Build context is the repo root, and it takes no secret:
#   docker build -f apps/completeautomate/Dockerfile -t completeautomate-preview .
FROM node:22-alpine AS builder

WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
COPY apps/completeautomate/package.json apps/completeautomate/
COPY packages/shell/package.json packages/shell/
COPY packages/theme/package.json packages/theme/

RUN npm ci --workspace @repo/completeautomate --include-workspace-root=false --no-audit --no-fund

COPY packages/ packages/
COPY apps/completeautomate/ apps/completeautomate/

# Public build metadata written into public/version.json by prebuild.
ARG GITHUB_SHA
ENV GITHUB_SHA=${GITHUB_SHA}

RUN npm run build --workspace @repo/completeautomate

FROM nginx:alpine

COPY apps/completeautomate/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /repo/apps/completeautomate/out /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
