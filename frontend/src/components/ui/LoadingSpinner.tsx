/**
 * Composant Spinner de chargement réutilisable
 */

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export default function LoadingSpinner({ size = 'md', className = '' }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div
        className={`${sizeClasses[size]} border-blue-600 border-t-transparent rounded-full animate-spin`}
      />
    </div>
  );
}

export function LoadingCard({ message = 'Chargement...' }: { message?: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
      <div className="flex flex-col items-center justify-center gap-4">
        <LoadingSpinner size="lg" />
        <p className="text-gray-600 dark:text-gray-300">{message}</p>
      </div>
    </div>
  );
}

export function LoadingPage({ message = 'Chargement de la page...' }: { message?: string }) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-6">
      <div className="text-center">
        <LoadingSpinner size="lg" className="mb-4" />
        <p className="text-xl text-gray-600 dark:text-gray-300">{message}</p>
      </div>
    </div>
  );
}
