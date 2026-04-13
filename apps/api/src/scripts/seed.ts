import { randomUUID } from 'node:crypto';

import { Pool } from 'pg';

const leads = [
  {
    name: 'Mariana Solis',
    company: 'Cafe del Valle',
    contactChannel: 'email',
    source: 'website_form',
    message: 'We want to automate inbound sales follow-up and centralize our customer pipeline.',
    budgetHint: '$2,500 monthly',
    email: 'mariana@cafedelvalle.cr',
  },
  {
    name: 'Luis Quesada',
    company: 'Constructora Pacifica',
    contactChannel: 'phone',
    source: 'referral',
    message: 'Urgent need for a quoting workflow and operations dashboard for our field team.',
    budgetHint: '$8,000 project',
    phone: '+50688887777',
  },
  {
    name: 'Gabriela Nunez',
    company: 'Clinica Santa Ana',
    contactChannel: 'whatsapp',
    source: 'whatsapp_inbound',
    message: 'Looking for a patient intake bot and CRM integration for private clinic operations.',
    budgetHint: '$4,000 setup',
    phone: '+50685554444',
  },
  {
    name: 'Daniel Araya',
    company: 'Ruta Verde Logistics',
    contactChannel: 'linkedin',
    source: 'linkedin',
    message: 'We are exploring BI dashboards and alerts for our transport operation.',
    budgetHint: '',
    email: 'daniel@rutaverde.cr',
  },
  {
    name: 'Valeria Mendez',
    company: 'Hotel Punta Sur',
    contactChannel: 'email',
    source: 'website_form',
    message: 'Need help connecting reservations, billing, and sales follow-up into a cleaner workflow.',
    budgetHint: '$3,500 monthly',
    email: 'valeria@puntasur.cr',
  },
];

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const tenantId = process.env.DEFAULT_TENANT_ID ?? 'zona-sur-tech';
  const pool = new Pool({ connectionString });

  try {
    for (const lead of leads) {
      const correlationId = randomUUID();
      await pool.query(
        `INSERT INTO leads
          (tenant_id, correlation_id, status, source, name, company, contact_channel, email, phone, message, budget_hint)
         VALUES
          ($1, $2, 'new', $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          tenantId,
          correlationId,
          lead.source,
          lead.name,
          lead.company,
          lead.contactChannel,
          lead.email ?? null,
          lead.phone ?? null,
          lead.message,
          lead.budgetHint || null,
        ],
      );
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});

