import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import * as path from 'node:path';
import type { NextConfig } from 'next';

import withSerwistInit from '@serwist/next';

const readGitRevision = (): string | undefined => {
  try {
    const gitDir = path.join(process.cwd(), '.git');
    const head = readFileSync(path.join(gitDir, 'HEAD'), 'utf-8').trim();
    if (!head.startsWith('ref: ')) {
      return head || undefined;
    }
    const ref = head.slice('ref: '.length);
    const refPath = path.join(gitDir, ref);
    if (existsSync(refPath)) {
      return readFileSync(refPath, 'utf-8').trim() || undefined;
    }
    return readFileSync(path.join(gitDir, 'packed-refs'), 'utf-8')
      .split('\n')
      .find((line) => line.endsWith(` ${ref}`))
      ?.split(' ')[0];
  } catch {
    return undefined;
  }
};

const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ??
  process.env.GITHUB_SHA ??
  process.env.CF_PAGES_COMMIT_SHA ??
  readGitRevision() ??
  randomUUID();

const withSerwist = withSerwistInit({
  swSrc: 'app/sw.ts',
  swDest: 'public/sw.js',
  cacheOnNavigation: true,
  register: false,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV !== 'production',
  additionalPrecacheEntries: [{ url: '/offline', revision }],
  exclude: [/.map$/, /^manifest.*\.js$/],
  globPublicPatterns: [
    '*.{js,css,html,ico,png,jpg,jpeg,svg,woff2}',
    'icons/**/*.{png,svg}',
  ],
});

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin-allow-popups',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      [
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
        'https://apis.google.com',
        'https://accounts.google.com',
      ].join(' '),
      "style-src 'self' 'unsafe-inline' https://accounts.google.com",
      "img-src 'self' data: blob: https://res.cloudinary.com https://*.google.com https://*.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      [
        "connect-src 'self'",
        'https://*.googleapis.com',
        'https://*.firebaseio.com',
        'wss://*.firebaseio.com',
        'https://res.cloudinary.com',
        'https://identitytoolkit.googleapis.com',
        'https://accounts.google.com',
        'https://apis.google.com',
      ].join(' '),
      "frame-src 'self' https://accounts.google.com https://apis.google.com https://*.firebaseapp.com",
      "frame-ancestors 'none'",
    ].join('; '),
  },
];

const nextConfig: NextConfig = {
  serverExternalPackages: [
    'firebase-admin',
    '@google-cloud/firestore',
    '@google-cloud/storage',
    '@grpc/grpc-js',
    'google-gax',
    '@opentelemetry/api',
  ],
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
    formats: ['image/avif', 'image/webp'],
  },
};

export default withSerwist(nextConfig);
