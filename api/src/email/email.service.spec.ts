import { EmailService } from './email.service';

const resendSend = jest.fn();
const smtpSend = jest.fn();
jest.mock('resend', () => ({ Resend: jest.fn().mockImplementation(() => ({ emails: { send: resendSend } })) }));
jest.mock('nodemailer', () => ({ createTransport: jest.fn(() => ({ sendMail: smtpSend })) }));

const settings = { get: jest.fn().mockResolvedValue('') } as any;

function make(env: Record<string, string>) {
  for (const k of ['RESEND_API_KEY', 'GMAIL_USER', 'GMAIL_PASS', 'MAIL_PROVIDER', 'RESEND_DAILY_LIMIT', 'RESEND_MONTHLY_LIMIT', 'GMAIL_DAILY_LIMIT', 'GMAIL_MONTHLY_LIMIT', 'ADMIN_NOTIFY_EMAIL']) delete process.env[k];
  Object.assign(process.env, env);
  return new EmailService(settings);
}

beforeEach(() => {
  resendSend.mockReset().mockResolvedValue({ data: { id: 'x' }, error: null });
  smtpSend.mockReset().mockResolvedValue({ messageId: 'y' });
});

describe('EmailService con dos proveedores', () => {
  it('usa Resend como principal y Gmail de respaldo cuando Resend falla', async () => {
    const svc = make({ RESEND_API_KEY: 're_test', GMAIL_USER: 'yo@gmail.com', GMAIL_PASS: 'abcd efgh' });
    expect(svc.provider).toBe('resend');
    expect(await svc.send('a@b.com', 'Hola', '<p>x</p>')).toBe(true);
    expect(resendSend).toHaveBeenCalledTimes(1);
    expect(smtpSend).not.toHaveBeenCalled();

    resendSend.mockResolvedValueOnce({ data: null, error: { name: 'internal_server_error', message: 'boom' } });
    expect(await svc.send('a@b.com', 'Hola', '<p>x</p>')).toBe(true);
    expect(smtpSend).toHaveBeenCalledTimes(1);
    expect(smtpSend.mock.calls[0][0].from).toContain('yo@gmail.com');
    // El fallo genérico no pausa a Resend: el siguiente vuelve a intentarlo primero.
    await svc.send('a@b.com', 'Hola', '<p>x</p>');
    expect(resendSend).toHaveBeenCalledTimes(3);
  });

  it('al agotar la cuota diaria de Resend pasa a Gmail sin intentar Resend', async () => {
    const svc = make({ RESEND_API_KEY: 're_test', GMAIL_USER: 'yo@gmail.com', GMAIL_PASS: 'p', RESEND_DAILY_LIMIT: '2' });
    await svc.send('a@b.com', 's', 'h');
    await svc.send('a@b.com', 's', 'h');
    await svc.send('a@b.com', 's', 'h');
    expect(resendSend).toHaveBeenCalledTimes(2);
    expect(smtpSend).toHaveBeenCalledTimes(1);
    const [resend, gmail] = svc.usage();
    expect(resend).toMatchObject({ provider: 'resend', sentToday: 2, dailyLimit: 2, available: false });
    expect(gmail).toMatchObject({ provider: 'gmail', sentToday: 1, available: true });
  });

  it('si Resend responde "cuota diaria agotada" queda en pausa el resto del día', async () => {
    const svc = make({ RESEND_API_KEY: 're_test', GMAIL_USER: 'yo@gmail.com', GMAIL_PASS: 'p' });
    resendSend.mockResolvedValueOnce({ data: null, error: { name: 'daily_quota_exceeded', message: 'You have reached your daily email sending quota.' } });
    expect(await svc.send('a@b.com', 's', 'h')).toBe(true);
    await svc.send('a@b.com', 's', 'h');
    expect(resendSend).toHaveBeenCalledTimes(1);
    expect(smtpSend).toHaveBeenCalledTimes(2);
    expect(svc.usage()[0].available).toBe(false);
  });

  it('respeta MAIL_PROVIDER=gmail como principal y usa Resend si Gmail agota su límite', async () => {
    const svc = make({ RESEND_API_KEY: 're_test', GMAIL_USER: 'yo@gmail.com', GMAIL_PASS: 'p', MAIL_PROVIDER: 'gmail' });
    expect(svc.provider).toBe('gmail');
    smtpSend.mockRejectedValueOnce(new Error('454 4.7.0 Daily user sending limit exceeded'));
    expect(await svc.send('a@b.com', 's', 'h')).toBe(true);
    expect(resendSend).toHaveBeenCalledTimes(1);
    await svc.send('a@b.com', 's', 'h');
    expect(smtpSend).toHaveBeenCalledTimes(1);
    expect(resendSend).toHaveBeenCalledTimes(2);
  });

  it('con un solo proveedor y fallo devuelve false; sin ninguno simula y devuelve true', async () => {
    const solo = make({ RESEND_API_KEY: 're_test' });
    resendSend.mockResolvedValueOnce({ data: null, error: { name: 'x', message: 'no' } });
    expect(await solo.send('a@b.com', 's', 'h')).toBe(false);
    const none = make({});
    expect(none.isConfigured()).toBe(false);
    expect(await none.send('a@b.com', 's', 'h')).toBe(true);
    expect(none.usage()).toEqual([]);
  });
});
