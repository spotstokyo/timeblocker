export default function Loading() {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-gray-50 dark:bg-gray-950">
            <div className="flex flex-col items-center gap-2">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600 dark:border-gray-800 dark:border-t-blue-500" />
                <p className="text-sm text-gray-500 dark:text-gray-400">Loading schedule...</p>
            </div>
        </div>
    );
}
