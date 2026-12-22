import { describe, expect, it } from '@jest/globals';
import User from '../../src/modules/users/user.model.js';
import Application, { APPLICATION_STATUSES } from '../../src/modules/applications/application.model.js';

describe('database models', () => {
  it('normalizes user email and never serializes passwordHash', () => {
    const user = new User({ name: ' Taylor ', email: ' TAYLOR@EXAMPLE.COM ', passwordHash: 'bcrypt-hash' });
    const serialized = user.toJSON();
    expect(user.email).toBe('taylor@example.com');
    expect(serialized).not.toHaveProperty('passwordHash');
    expect(User.schema.path('passwordHash').options.select).toBe(false);
    expect(User.schema.options.timestamps).toBe(true);
    expect(User.schema.indexes()).toContainEqual([{ email: 1 }, { unique: true }]);
  });

  it('defines application ownership, statuses, date default, and compound index', async () => {
    const application = new Application({
      userId: '65aa00000000000000000001', companyName: ' Example Co ', role: 'Intern',
    });
    await application.validate();
    expect(application.companyName).toBe('Example Co');
    expect(APPLICATION_STATUSES).toEqual(['Applied', 'Assessment', 'Interview', 'Offered', 'Rejected']);
    expect(application.applicationDate).toBeInstanceOf(Date);
    expect(Application.schema.indexes()).toContainEqual([{ userId: 1, applicationDate: -1 }, {}]);
  });

  it('rejects unsupported statuses and non-HTTP job URLs', async () => {
    const application = new Application({
      userId: '65aa00000000000000000001', companyName: 'Example Co', role: 'Intern',
      status: 'Pending', jobUrl: 'javascript:alert(1)',
    });
    await expect(application.validate()).rejects.toMatchObject({ name: 'ValidationError' });
  });
});
