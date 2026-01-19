/**
 * Composant d'affichage d'erreur réutilisable
 */

interface ErrorMessageProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  variant?: 'error' | 'warning' | 'info';
}

export default function ErrorMessage({
  title,
  message,
  onRetry,
  onDismiss,
  variant = 'error',
}: ErrorMessageProps) {
  const colors = {
    error: {
      bg: 'bg-red-50 dark:bg-red-900/20',
      border: 'border-red-200 dark:border-red-800',
      icon: 'text-red-600 dark:text-red-400',
      title: 'text-red-800 dark:text-red-300',
      text: 'text-red-700 dark:text-red-400',
      button: 'bg-red-600 hover:bg-red-700 text-white',
    },
    warning: {
      bg: 'bg-yellow-50 dark:bg-yellow-900/20',
      border: 'border-yellow-200 dark:border-yellow-800',
      icon: 'text-yellow-600 dark:text-yellow-400',
      title: 'text-yellow-800 dark:text-yellow-300',
      text: 'text-yellow-700 dark:text-yellow-400',
      button: 'bg-yellow-600 hover:bg-yellow-700 text-white',
    },
    info: {
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      border: 'border-blue-200 dark:border-blue-800',
      icon: 'text-blue-600 dark:text-blue-400',
      title: 'text-blue-800 dark:text-blue-300',
      text: 'text-blue-700 dark:text-blue-400',
      button: 'bg-blue-600 hover:bg-blue-700 text-white',
    },
  };

  const style = colors[variant];

  return (
    <div className={`${style.bg} ${style.border} border rounded-lg p-4 relative`}>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className={`absolute top-2 right-2 ${style.icon} hover:opacity-70`}
          aria-label="Fermer"
        >
          <span className="text-xl">×</span>
        </button>
      )}
      
      <div className="flex items-start gap-3">
        <span className={`${style.icon} flex-shrink-0 mt-0.5 text-xl`}>⚠️</span>
        
        <div className="flex-1">
          {title && <h3 className={`${style.title} font-semibold mb-1`}>{title}</h3>}
          <p className={`${style.text} text-sm`}>{message}</p>
          
          {onRetry && (
            <button
              onClick={onRetry}
              className={`mt-3 ${style.button} px-4 py-2 rounded text-sm font-medium flex items-center gap-2 transition-colors`}
            >
              <span>🔄</span>
              Réessayer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ErrorCard({
  title = 'Erreur',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8">
      <ErrorMessage title={title} message={message} onRetry={onRetry} variant="error" />
    </div>
  );
}

export function ErrorPage({
  title = 'Une erreur est survenue',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <ErrorMessage title={title} message={message} onRetry={onRetry} variant="error" />
      </div>
    </div>
  );
}
