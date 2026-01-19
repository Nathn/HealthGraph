import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
            HealthGraph AI
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
            Application d'analyse de données de santé utilisant l'IA et les standards FHIR
          </p>
          <p className="text-lg text-gray-500 dark:text-gray-400">
            Analysez vos données de santé, anticipez les risques et optimisez votre bien-être
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Écran 1: Dashboard Patient */}
          <Link href="/dashboard" className="group">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow h-full">
              <div className="text-4xl mb-4">👤</div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                Dashboard Patient
              </h2>
              <p className="text-gray-600 dark:text-gray-300">
                Vue complète du profil patient avec timeline, conditions chroniques et médications
              </p>
            </div>
          </Link>

          {/* Écran 2: Vue Environnement */}
          <Link href="/environnement" className="group">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow h-full">
              <div className="text-4xl mb-4">🌍</div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                Environnement
              </h2>
              <p className="text-gray-600 dark:text-gray-300">
                Météo, qualité de l'air, niveau de pollen et alertes contextuelles
              </p>
            </div>
          </Link>

          {/* Écran 3: Early Warning */}
          <Link href="/alertes" className="group">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow h-full">
              <div className="text-4xl mb-4">⚠️</div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                Alertes Prédictives
              </h2>
              <p className="text-gray-600 dark:text-gray-300">
                Timeline des risques 48h, facteurs contributifs et actions recommandées
              </p>
            </div>
          </Link>

          {/* Écran 4: Health Twin */}
          <Link href="/simulation" className="group">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow h-full">
              <div className="text-4xl mb-4">🔮</div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                Health Twin
              </h2>
              <p className="text-gray-600 dark:text-gray-300">
                Simulez l'impact de vos changements de comportement sur votre santé
              </p>
            </div>
          </Link>

          {/* Écran 5: Visualisations */}
          <Link href="/correlations" className="group">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow h-full">
              <div className="text-4xl mb-4">📊</div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                Corrélations
              </h2>
              <p className="text-gray-600 dark:text-gray-300">
                Visualisations avancées et corrélations entre facteurs de santé
              </p>
            </div>
          </Link>

          {/* Design System
          <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg shadow-lg p-6 text-white">
            <div className="text-4xl mb-4">🎨</div>
            <h2 className="text-2xl font-bold mb-2">
              Design System
            </h2>
            <p className="text-purple-100">
              Interface basique avec Tailwind CSS, prête pour amélioration
            </p>
          </div> */}
        </div>
      </div>
    </main>
  );
}
