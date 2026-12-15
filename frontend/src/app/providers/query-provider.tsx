import { type ReactNode } from "react";
import {
    QueryCache,
    MutationCache,
    QueryClient,
    QueryClientProvider,
    isServer,
} from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

const MINUTE = 60 * 1000;

function shouldRetry(failureCount: number, error: unknown) {
    const status = (error as { status?: number })?.status;
    if (status && status >= 400 && status < 500) return false;
    return failureCount < 2;
}

function makeQueryClient() {
    return new QueryClient({
        queryCache: new QueryCache({
            onError: (error, query) => {
                if (query.state.data !== undefined) {
                    console.error(`Background refetch failed: ${query.queryKey}`, error);
                }
            },
        }),
        mutationCache: new MutationCache({
            onError: (error) => {
                console.error("Mutation failed", error);
            },
        }),
        defaultOptions: {
            queries: {
                staleTime: MINUTE,
                gcTime: 5 * MINUTE,
                retry: shouldRetry,
                retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30_000),
                refetchOnWindowFocus: false,
                refetchOnReconnect: true,
            },
            mutations: {
                retry: 0,
            },
        },
    });
}

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
    if (isServer) return makeQueryClient();
    return (browserQueryClient ??= makeQueryClient());
}

export function QueryProvider({ children }: { children: ReactNode }) {
    const queryClient = getQueryClient();

    return (
        <QueryClientProvider client={queryClient}>
            {children}
            {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
        </QueryClientProvider>
    );
}