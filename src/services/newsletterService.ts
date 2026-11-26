import { http } from '@/lib/http';

export const newsletterService = {
  async subscribe(email: string): Promise<void> {
    await http.post('/collections/newsletter_subscribers/records', {
      email,
      status: 'subscribed',
    });
  },
};
