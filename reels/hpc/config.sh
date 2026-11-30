# Shared settings for reel jobs on Northeastern Explorer. Account approved by the owner (2026-11-29).
REMOTE=explorer
ACCOUNT=cs7180.202630
ROOT=/scratch/pandya.kei/lineage
SIF=$ROOT/containers/playwright-v1.65.1-noble.sif
IMAGE=docker://mcr.microsoft.com/playwright:v1.65.1-noble
# Browsers bundled in the Playwright image (Chrome for Testing 159); nothing is downloaded on compute nodes.
CHROME_GPU=/ms-playwright/chromium-1255/chrome-linux64/chrome
CHROME_CPU=/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell
