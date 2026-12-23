import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'

/**
 * A save that reloads the lists it affects before it counts as finished.
 * It reloads after a failure too: the list may be out of date, which is why the server refused.
 */
export function useSave<Input, Result>(save: (input: Input) => Promise<Result>, ...affected: QueryKey[]) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSettled: () => Promise.all(affected.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  })
}
