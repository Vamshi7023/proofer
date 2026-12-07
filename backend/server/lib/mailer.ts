import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import type { Startup } from '../../shared/types.js';

export interface SmtpConfigInput {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
}

export interface TestSendInput {
  mode?: 'ethereal' | 'custom-smtp' | 'local-simulated';
  testRecipient: string;
  subject: string;
  body: string;
  senderName: string;
  senderEmail?: string;
  smtpConfig?: Partial<SmtpConfigInput>;
}

export interface TestSendResult {
  ok: boolean;
  deliveryMode: 'custom-smtp';
  actualRecipient: string;
  previewUrl?: string;
  messageId: string;
  note: string;
}

export function loadDotEnvValues(): Record<string, string> {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), 'backend', '.env'),
  ];
  const envPath = candidates.find((p) => fs.existsSync(p)) || candidates[0];
  const values: Record<string, string> = {};
  try {
    const raw = fs.readFileSync(envPath, 'utf-8');
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      values[key] = val;
    }
  } catch {
    // .env not present
  }
  return values;
}

export function getSmtpStatus(): {
  configured: boolean;
  host: string;
  port: number;
  user: string;
} {
  const dotEnv = loadDotEnvValues();
  const host = dotEnv.SMTP_HOST?.trim() || process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(dotEnv.SMTP_PORT || process.env.SMTP_PORT || 587);
  const user =
    dotEnv.EMAIL_USER?.trim() ||
    dotEnv.SMTP_USER?.trim() ||
    process.env.EMAIL_USER?.trim() ||
    process.env.SMTP_USER?.trim() ||
    '';
  const pass =
    dotEnv.EMAIL_PASS ||
    dotEnv.SMTP_PASS ||
    process.env.EMAIL_PASS ||
    process.env.SMTP_PASS ||
    '';
  return {
    configured: Boolean(host && user && pass),
    host,
    port,
    user,
  };
}

/**
 * Assignment safety rule: NEVER send emails to real founders or startup domains.
 * Blocks any recipient matching a curated startup domain or founder candidate email.
 */
export function assertSafeTestRecipient(recipient: string, startups: Startup[]): void {
  const normalized = recipient.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }

  const blockedDomains = new Set(startups.map((s) => s.domain.toLowerCase()));
  const blockedEmails = new Set(
    startups.flatMap((s) => s.founders.flatMap((f) => f.candidateEmails.map((e) => e.toLowerCase())))
  );

  const recipientDomain = normalized.split('@')[1];
  if (blockedEmails.has(normalized) || blockedDomains.has(recipientDomain)) {
    throw new Error(
      `Safety guard blocked send to ${recipient}: real founder and startup domains are disabled.`
    );
  }
}

export function resolveSmtpConfig(smtpConfig?: Partial<SmtpConfigInput>): SmtpConfigInput {
  if (smtpConfig?.host?.trim()) {
    const host = smtpConfig.host.trim();
    const port = Number(smtpConfig.port || 587);
    const secure = smtpConfig.secure !== undefined ? Boolean(smtpConfig.secure) : port === 465;
    const user = smtpConfig.user?.trim() || undefined;
    const pass = smtpConfig.pass || undefined;

    if (!Number.isFinite(port) || port <= 0) {
      throw new Error('SMTP server requires a valid hostname/IP and port number.');
    }

    if (host.toLowerCase().includes('gmail.com') && (!user || !pass)) {
      throw new Error(
        'Please add your Gmail address (EMAIL_USER) and App Password (EMAIL_PASS) in the .env file.'
      );
    }

    return { host, port, secure, user, pass };
  }

  const dotEnv = loadDotEnvValues();
  const host = dotEnv.SMTP_HOST?.trim() || process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(dotEnv.SMTP_PORT || process.env.SMTP_PORT || 587);
  const secure = smtpConfig?.secure !== undefined ? Boolean(smtpConfig.secure) : port === 465;
  const user =
    dotEnv.EMAIL_USER?.trim() ||
    dotEnv.SMTP_USER?.trim() ||
    process.env.EMAIL_USER?.trim() ||
    process.env.SMTP_USER?.trim() ||
    undefined;
  const pass =
    dotEnv.EMAIL_PASS ||
    dotEnv.SMTP_PASS ||
    process.env.EMAIL_PASS ||
    process.env.SMTP_PASS ||
    undefined;

  if (!host || !Number.isFinite(port) || port <= 0) {
    throw new Error('SMTP server requires a valid hostname/IP and port number.');
  }

  if (host.toLowerCase().includes('gmail.com') && (!user || !pass)) {
    throw new Error(
      'Please add your Gmail address (EMAIL_USER) and App Password (EMAIL_PASS) in the .env file.'
    );
  }

  return { host, port, secure, user, pass };
}

export function createSmtpTransporter(smtp: SmtpConfigInput) {
  const transportOptions: {
    host: string;
    port: number;
    secure: boolean;
    auth?: { user: string; pass: string };
    tls: { rejectUnauthorized: boolean };
  } = {
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    tls: { rejectUnauthorized: false },
  };

  if (smtp.user && smtp.pass) {
    transportOptions.auth = {
      user: smtp.user,
      pass: smtp.pass,
    };
  }

  return nodemailer.createTransport(transportOptions);
}

function resolveFromAddress(smtp: SmtpConfigInput, senderEmail?: string): string {
  return (
    smtp.user ||
    senderEmail?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    'noreply@signalreach.local'
  );
}

export async function sendSafeTestEmail(
  input: TestSendInput,
  startups: Startup[]
): Promise<TestSendResult> {
  assertSafeTestRecipient(input.testRecipient, startups);
  const smtp = resolveSmtpConfig(input.smtpConfig);
  const transporter = createSmtpTransporter(smtp);
  const fromEmail = resolveFromAddress(smtp, input.senderEmail);

  const info = await transporter.sendMail({
    from: `"${input.senderName}" <${fromEmail}>`,
    to: input.testRecipient,
    subject: input.subject,
    text: input.body,
  });

  return {
    ok: true,
    deliveryMode: 'custom-smtp',
    actualRecipient: input.testRecipient,
    messageId: info.messageId,
    note: `Email sent to: ${input.testRecipient} (please check spam folder too).`,
  };
}

export async function sendDirectSmtpBatch(
  items: {
    founderId: string;
    recipient: string;
    subject: string;
    body: string;
  }[],
  senderName: string,
  senderEmail: string | undefined,
  smtpConfig: Partial<SmtpConfigInput> | undefined,
  startups: Startup[]
): Promise<
  {
    founderId: string;
    recipient: string;
    ok: boolean;
    messageId?: string;
    note?: string;
    error?: string;
  }[]
> {
  for (const item of items) {
    assertSafeTestRecipient(item.recipient, startups);
  }

  const smtp = resolveSmtpConfig(smtpConfig);
  const transporter = createSmtpTransporter(smtp);
  const fromEmail = resolveFromAddress(smtp, senderEmail);

  const settled = await Promise.allSettled(
    items.map(async (item) => {
      const info = await transporter.sendMail({
        from: `"${senderName}" <${fromEmail}>`,
        to: item.recipient,
        subject: item.subject,
        text: item.body,
      });
      return {
        founderId: item.founderId,
        recipient: item.recipient,
        ok: true,
        messageId: info.messageId,
        note: `Email sent to: ${item.recipient} (please check spam folder too).`,
      };
    })
  );

  return settled.map((res, idx) => {
    if (res.status === 'fulfilled') {
      return res.value;
    }
    return {
      founderId: items[idx].founderId,
      recipient: items[idx].recipient,
      ok: false,
      error: res.reason instanceof Error ? res.reason.message : 'SMTP send failed',
    };
  });
}
