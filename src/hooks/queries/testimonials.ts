import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  CreateTestimonialPayload,
  Testimonial,
  UpdateTestimonialPayload,
} from '@/types/api';

export const testimonialKeys = {
  all: ['testimonials'] as const,
};

export function useTestimonials() {
  return useQuery<Testimonial[]>({
    queryKey: testimonialKeys.all,
    queryFn: async () => {
      try {
        const { data } = await api.get<Testimonial[] | { items: Testimonial[] }>(
          '/testimonials'
        );
        if (Array.isArray(data)) return data;
        if (data && Array.isArray(data.items)) return data.items;
        return [];
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status === 404) return [];
        throw err;
      }
    },
    staleTime: 60_000,
  });
}

export function useCreateTestimonial() {
  const queryClient = useQueryClient();

  return useMutation<Testimonial, Error, CreateTestimonialPayload>({
    mutationFn: async (payload) => {
      const { data } = await api.post<Testimonial>('/testimonials', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: testimonialKeys.all });
    },
  });
}

export function useUpdateTestimonial() {
  const queryClient = useQueryClient();

  return useMutation<
    Testimonial,
    Error,
    { id: number; payload: UpdateTestimonialPayload }
  >({
    mutationFn: async ({ id, payload }) => {
      const { data } = await api.patch<Testimonial>(
        `/testimonials/${id}`,
        payload
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: testimonialKeys.all });
    },
  });
}

export function useDeleteTestimonial() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, number>({
    mutationFn: async (id) => {
      await api.delete(`/testimonials/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: testimonialKeys.all });
    },
  });
}
