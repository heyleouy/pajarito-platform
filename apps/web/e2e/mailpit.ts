/** Reads mail captured by the local Mailpit (never real inboxes). */
import { expect } from '@playwright/test';

const MAILPIT = process.env.MAIL_UI_URL ?? 'http://127.0.0.1:55424';

interface Summary {
  ID: string;
  Created: string;
}

/** Waits for the newest message to `to` sent after `since` and returns its plain text. */
export async function latestMail(to: string, since: Date): Promise<string> {
  let id: string | undefined;
  await expect
    .poll(
      async () => {
        const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
        const { messages } = (await res.json()) as { messages: Summary[] };
        id = messages.find((m) => new Date(m.Created) >= since)?.ID;
        return Boolean(id);
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  const res = await fetch(`${MAILPIT}/api/v1/message/${id}`);
  return ((await res.json()) as { Text: string }).Text;
}
