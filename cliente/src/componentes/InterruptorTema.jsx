import { Sun, Moon } from 'lucide-react';
import { usarTema } from '../contextos/ContextoTema.jsx';

export default function InterruptorTema({ className = '' }) {
  const { esOscuro, alternarTema } = usarTema();
  const etiquetaAccesible = esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={esOscuro}
      aria-label={etiquetaAccesible}
      title={etiquetaAccesible}
      onClick={alternarTema}
      className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border p-1 transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0b0e11] ${
        esOscuro
          ? 'border-slate-700 bg-slate-800'
          : 'border-amber-300 bg-amber-100'
      } ${className}`}
    >
      <span
        className={`flex h-6 w-6 transform items-center justify-center rounded-full shadow-md transition-transform duration-300 ${
          esOscuro
            ? 'translate-x-6 bg-[#0b0e11] text-amber-400'
            : 'translate-x-0 bg-white text-amber-500'
        }`}
      >
        {esOscuro ? (
          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Sun className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
