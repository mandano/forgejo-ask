#!/bin/sh
# Builds the backend image (`npm run build:container`) and stamps it with the backend's version,
# see infrastructure/scripts/versioning/Readme.md:
# - the tags `localhost/forgejo-ask-backend:<version>` and `:latest`,
# - the OCI labels `org.opencontainers.image.version` and `.revision`,
# - FORGEJO_ASK_VERSION in the image, which the backend logs at startup.
#
# Run it from the repository root. The version is `x.y.z`, `x.y.z.N` or `x.y.z.N+dirty` (see
# infrastructure/scripts/versioning/src/DescribeVersion.ts). An image tag can't hold `+`, so the
# tag says `-dirty` instead. The version comes from the CI image (`in-container`), like every
# other node command; git and podman run on the host.
set -eu

image="localhost/forgejo-ask-backend"
version=$(npm run --silent in-container -- npm run --silent versioning:version -- backend --label)
revision=$(git rev-parse HEAD)
tag=$(printf '%s' "$version" | tr '+' '-')

echo "Building $image:$tag (version $version, revision $revision)."
podman build \
  --tag "$image:$tag" \
  --tag "$image:latest" \
  --build-arg "FORGEJO_ASK_VERSION=$version" \
  --build-arg "FORGEJO_ASK_REVISION=$revision" \
  --file infrastructure/containerfiles/backend/Containerfile \
  --ignorefile infrastructure/containerfiles/backend/.containerignore \
  .
