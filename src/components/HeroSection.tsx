import { Shield, Globe, Award } from 'lucide-react';

export default function HeroSection() {
  return (
    <main
      className="relative flex-1 min-h-screen overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #1e3010 0%, #243815 30%, #1a2c0e 60%, #152308 100%)' }}
    >
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 200px 150px at 10% 20%, #5a7a28 0%, transparent 100%),
            radial-gradient(ellipse 300px 200px at 30% 70%, #1a2a08 0%, transparent 100%),
            radial-gradient(ellipse 250px 180px at 60% 15%, #3d5218 0%, transparent 100%),
            radial-gradient(ellipse 180px 220px at 80% 60%, #2a3a10 0%, transparent 100%),
            radial-gradient(ellipse 150px 160px at 50% 90%, #4a6a1e 0%, transparent 100%)
          `
        }}
      />

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <img
          src="/logo_instituto.png"
          alt="Superior Institute of Human Rights"
          className="w-96 h-96 object-contain select-none"
          style={{ opacity: 0.08, filter: 'grayscale(30%)' }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-20">
        <div className="text-center mb-24">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="h-px w-16" style={{ background: 'linear-gradient(90deg, transparent, #c8a94a)' }} />
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: '#c8a94a' }}>
              Internacional
            </span>
            <div className="h-px w-16" style={{ background: 'linear-gradient(90deg, #c8a94a, transparent)' }} />
          </div>
          <br></br>
          <h1
            className="text-5xl font-black tracking-wide uppercase mb-4"
            style={{ color: '#e6c96a', textShadow: '0 2px 20px rgba(200,169,74,0.4)', letterSpacing: '0.05em' }}
          >
            Superior Institute
          </h1>
          <h2
            className="text-3xl font-bold tracking-widest uppercase mb-6"
            style={{ color: '#c8a94a', letterSpacing: '0.15em' }}
          >
            of Human Rights
          </h2>
          <br></br>
          <p className="text-stone-400 text-base max-w-xl mx-auto leading-relaxed">
            Formacion militar en Derechos Humanos, Derecho Internacional Humanitario e Inteligencia para fuerzas armadas a nivel mundial.
          </p>
        </div>
        <br></br>
        <br></br>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 w-full max-w-5xl">

          {[

            {

              icon: <Shield size={32} style={{ color: '#c8a94a' }} />,
              title: 'Derechos Humanos',
              desc: 'Formacion integral en DDHH y Derecho Internacional Humanitario para operaciones militares legitimas y respetuosas.'
            },
            {
              icon: <Globe size={32} style={{ color: '#c8a94a' }} />,
              title: 'Alcance Global',
              desc: 'Programas internacionales de capacitacion que integran normativas globales con realidades operativas locales.'
            },
            {
              icon: <Award size={32} style={{ color: '#c8a94a' }} />,
              title: 'Certificaciones',
              desc: 'Certificaciones reconocidas internacionalmente en DDHH, DIH, inteligencia y equidad de genero en operaciones.'
            }
          ].map((card) => (
            <div
              key={card.title}
              className="group p-8 py-14 min-h-[250px] flex flex-col items-center justify-center text-center rounded-sm transition-all duration-300 hover:-translate-y-2"
              style={{
                background: 'rgba(0,0,0,0.35)',
                border: '1px solid rgba(200,169,74,0.25)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(200,169,74,0.6)';
                (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 30px rgba(200,169,74,0.15)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(200,169,74,0.25)';
                (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.3)';
              }}
            >
              <div className="mb-5 flex justify-center">{card.icon}</div>
              <h3 className="text-base font-bold tracking-wider uppercase mb-3" style={{ color: '#e6c96a' }}>
                {card.title}
              </h3>
              <p className="text-stone-400 text-sm leading-relaxed max-w-[250px]">{card.desc}</p>
            </div>
          ))}
        </div>
        <br></br>
        <br></br>
        <div className="mt-16 flex items-center gap-8 opacity-40">
          <div className="h-px w-24" style={{ background: 'linear-gradient(90deg, transparent, #c8a94a)' }} />
          <span className="text-xs tracking-widest uppercase" style={{ color: '#c8a94a' }}>
            Honor · Deber · Justicia
          </span>
          <div className="h-px w-24" style={{ background: 'linear-gradient(90deg, #c8a94a, transparent)' }} />
        </div>
      </div>
    </main>
  );
}
