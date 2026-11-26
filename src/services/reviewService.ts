import { http } from '@/lib/http';
import { escapeFilter } from './mappers';
import type { Review } from '@/types/models';

export const reviewService = {
  async listByProduct(productId: string): Promise<Review[]> {
    const response = await http.get('/collections/reviews/records', {
      params: {
        perPage: 50,
        sort: '-created',
        filter: `product = "${escapeFilter(productId)}" && status = "approved"`,
      },
    });
    return response.data.items as Review[];
  },

  async listLatest(limit = 3): Promise<Review[]> {
    const response = await http.get('/collections/reviews/records', {
      params: {
        perPage: limit,
        sort: '-created',
        filter: 'status = "approved" && rating >= 4',
      },
    });
    return response.data.items as Review[];
  },

  async create(input: {
    userId: string;
    productId: string;
    rating: number;
    title: string;
    content: string;
    authorName: string;
  }): Promise<Review> {
    const response = await http.post('/collections/reviews/records', {
      user: input.userId,
      product: input.productId,
      rating: input.rating,
      title: input.title,
      content: input.content,
      author_name: input.authorName,
    });
    return response.data as Review;
  },
};
