import { useMutation, useQueryClient } from '@tanstack/react-query'
import { issueCertificate } from '@/features/assignments/api'

/** "Get your certificate" button: asks the server to issue it once every lesson is done. */
export function useIssueCertificate(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => issueCertificate(courseId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['certificates'] })
    },
  })
}
