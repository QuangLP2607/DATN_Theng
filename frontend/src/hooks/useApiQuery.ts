import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from "@tanstack/react-query";

type ApiQueryOptions<TData> = Omit<
  UseQueryOptions<TData, Error, TData, QueryKey>,
  "queryKey" | "queryFn"
>;

const useApiQuery = <TData>(
  key: QueryKey,
  params: unknown,
  api: () => Promise<TData>,
  options?: ApiQueryOptions<TData>,
) => {
  return useQuery<TData, Error, TData, QueryKey>({
    queryKey: [...key, params],
    queryFn: api,
    ...options,
  });
};

export default useApiQuery;
