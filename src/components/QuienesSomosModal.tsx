import { X, Shield, BookOpen, Eye } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function QuienesSomosModal({ isOpen, onClose }: Props) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(10, 18, 5, 0.85)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-sm"
        style={{
          background: 'linear-gradient(160deg, #1a2a08 0%, #2d4012 40%, #1e3010 100%)',
          border: '1px solid #c8a94a',
          boxShadow: '0 0 40px rgba(200,169,74,0.2), inset 0 0 60px rgba(0,0,0,0.3)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, #e6c96a, transparent)' }} />
        <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, #c8a94a, transparent)' }} />
        <br></br>
        <div className="px-8 py-5 border-b border-amber-800/40" style={{ paddingLeft: '10%', paddingRight: '10%' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield size={24} style={{ color: '#c8a94a' }} />
              <h2 className="text-xl font-bold tracking-widest uppercase" style={{ color: '#e6c96a' }}>
                Quienes Somos
              </h2>
            </div>
            <br></br>
            <button
              onClick={onClose}
              className="p-1 transition-colors hover:text-amber-400"
              style={{ color: '#c8a94a' }}
            >
              <X size={22} />
            </button>
          </div>
        </div>
        <div className="py-10 space-y-12" style={{ paddingLeft: '12%', paddingRight: '12%' }}>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <BookOpen size={20} style={{ color: '#c8a94a' }} />
              <h3 className="text-lg font-bold tracking-widest uppercase" style={{ color: '#c8a94a' }}>
                Mision
              </h3>
            </div>
            <br></br>
            <p className="text-stone-300 leading-relaxed text-sm">
              La formacion militar en Derechos Humanos (DDHH) es crucial para garantizar que el uso de la fuerza sea
              legitimo, legal y respetuoso de la dignidad humana. Capacita a las fuerzas armadas en DDHH, Derecho
              Internacional Humanitario (DIH), uso de armas no letales y equidad de genero, integrandolos en sus
              operaciones y entrenamiento tecnico.
            </p>
          </section>

          <section>
            <br></br>
            <div className="flex items-center gap-3 mb-4">
              <Shield size={20} style={{ color: '#c8a94a' }} />
              <h3 className="text-lg font-bold tracking-widest uppercase" style={{ color: '#c8a94a' }}>
                Aspectos Clave de la Formacion
              </h3>
            </div>
            <br></br>
            <ul className="space-y-3">
              {[
                { title: 'Marco Legal', desc: 'Capacitacion en la Constitucion y normativas internacionales.' },
                { title: 'Uso Legitimo de la Fuerza', desc: 'Talleres sobre el uso de armas menos letales y protocolos de actuacion.' },
                { title: 'Derecho Internacional Humanitario (DIH)', desc: 'Normas aplicables en conflictos armados.' },
                { title: 'Genero e Interculturalidad', desc: 'Sensibilizacion sobre el acoso y respeto a la diversidad en operaciones.' },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3" style={{ marginBottom: '5px' }}>
                  <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: '#c8a94a' }} />
                  <span className="text-stone-300 text-sm leading-relaxed">
                    <span className="font-semibold" style={{ color: '#e6c96a' }}>{item.title}:</span>{' '}
                    {item.desc}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <br></br>
          <section>
            <h3 className="text-base font-bold tracking-widest uppercase mb-3" style={{ color: '#c8a94a' }}>
              Componentes y Metodologia
            </h3>
            <br></br>
            <ul className="space-y-3">
              {[
                { title: 'Escuelas Militares', desc: 'Integracion de valores como liderazgo y responsabilidad.' },
                { title: 'Seminarios y Cursos', desc: 'Seminarios sobre derechos, igualdad y control fisico.' },
                { title: 'Actualizacion Continua', desc: 'Actualizacion de conocimientos sobre DDHH y DIH.' },
                { title: 'Entornos Virtuales', desc: 'Capacitacion en entornos virtuales y modalidades hibridas.' },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3" style={{ marginBottom: '5px' }}>
                  <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: '#c8a94a' }} />
                  <span className="text-stone-300 text-sm leading-relaxed">
                    <span className="font-semibold" style={{ color: '#e6c96a' }}>{item.title}:</span>{' '}
                    {item.desc}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, #c8a94a40, transparent)' }} />
          <br></br>
          <section>
            <div className="flex items-center gap-3 mb-4">
              <Eye size={20} style={{ color: '#c8a94a' }} />
              <h3 className="text-lg font-bold tracking-widest uppercase" style={{ color: '#c8a94a' }}>
                Inteligencia
              </h3>

            </div>
            <br></br>
            <p className="text-stone-300 leading-relaxed text-sm mb-5">
              Capacitar al personal en recoleccion, analisis y contrainteligencia para la toma de decisiones
              estrategicas. Estas formaciones abarcan niveles tacticos y operativos, incluyendo ciberinteligencia,
              inteligencia tecnica y aerea.
            </p>
            <br></br>
            <h4 className="text-base font-bold tracking-wider uppercase mb-3" style={{ color: '#c8a94a' }}>
              Principales Opciones y Tematicas de Cursos
            </h4>
            <br></br>
            <ul className="space-y-3">
              {[
                { title: 'Fundamentos Basicos', desc: 'Entrenamiento en inteligencia y contrainteligencia para operaciones terrestres y seguridad.' },
                { title: 'Ciberinteligencia y Tecnologia', desc: 'Cursos especializados sobre ciberdefensa, ciberseguridad y TIC aplicadas a la inteligencia.' },
                { title: 'Inteligencia Tecnica', desc: 'Formacion sobre el uso de recursos tecnologicos aplicados a operaciones de inteligencia militar.' },
                { title: 'Inteligencia Aerea', desc: 'Capacitacion internacional para la soberania aerea y operaciones aeroespaciales.' },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3" style={{ marginBottom: '5px' }}>
                  <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: '#c8a94a' }} />
                  <span className="text-stone-300 text-sm leading-relaxed">
                    <span className="font-semibold" style={{ color: '#e6c96a' }}>{item.title}:</span>{' '}
                    {item.desc}
                  </span>
                </li>
              ))}
            </ul>
            <br></br>
          </section>
        </div>
      </div>
    </div>
  );
}
