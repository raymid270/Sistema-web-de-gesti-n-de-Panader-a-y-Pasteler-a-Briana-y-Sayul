module.exports = {
  forbidden: [
    { name: 'no-feature-cross-imports', severity: 'warn', comment: 'Features should communicate through public APIs.', from: { path: '^apps/web/src/features/([^/]+)/' }, to: { path: '^apps/web/src/features/(?!$1/)' } },
    { name: 'no-domain-framework-imports', severity: 'error', comment: 'Domain layers stay independent of frameworks.', from: { path: 'domain' }, to: { path: 'node_modules/(?:@nestjs|prisma)' } },
  ],
  options: { doNotFollow: { path: 'node_modules' }, exclude: 'node_modules' },
};
