export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ id: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured.');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? 'ShipPulse AI <hello@okship-showcase.vercel.app>',
      to: [opts.to],
      subject: opts.subject,
      html: opts.html
    })
  });
  if (!res.ok) throw new Error(`Resend failed: HTTP ${res.status}`);
  return (await res.json()) as { id: string };
}

export async function sendWelcomeEmail(opts: { to: string; name?: string }) {
  const greeting = opts.name ? `Hi ${opts.name},` : 'Welcome,';
  return sendEmail({
    to: opts.to,
    subject: 'Welcome to ShipPulse AI',
    html: `<p>${greeting}</p><p>Thanks for joining <strong>ShipPulse AI</strong>. Open your <a href="https://okship-showcase.vercel.app/dashboard">dashboard</a> anytime to get started.</p>`
  });
}

export async function sendPaymentReceiptEmail(opts: { to: string; plan: string; amountUsd: string }) {
  return sendEmail({
    to: opts.to,
    subject: 'Your ShipPulse AI receipt',
    html: `<p>Thanks for upgrading to <strong>${opts.plan}</strong> ($${opts.amountUsd} USD).</p><p>You can manage or cancel your subscription anytime from your <a href="https://okship-showcase.vercel.app/dashboard">dashboard</a>.</p>`
  });
}

export async function sendMagicLinkEmail(opts: { to: string; url: string }) {
  return sendEmail({
    to: opts.to,
    subject: 'Your ShipPulse AI sign-in link',
    html: `<p>Click the link below to sign in to <strong>ShipPulse AI</strong>:</p><p><a href="${opts.url}">Sign in to ShipPulse AI</a></p><p>If you did not request this email, you can safely ignore it.</p>`
  });
}
