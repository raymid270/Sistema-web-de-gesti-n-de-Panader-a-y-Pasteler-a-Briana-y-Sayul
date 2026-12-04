// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { HealthController } from './health.controller';

describe('[Component: Health][Core][Fast] HealthController', () => {
  it('reporta el estado y la identidad de esta API', () => {
    expect(new HealthController().check()).toMatchObject({ status: 'ok', service: 'pangest-api' });
  });
});
