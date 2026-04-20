import { Shield, Globe, Award, PlayCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function HeroSection() {
  const { t } = useTranslation();

  return (
    <main
      className="relative flex-1 min-h-screen overflow-hidden bg-black"
    >
      {/* PROFESSIONAL VIDEO BACKGROUND */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover opacity-50 block"
        style={{ filter: 'brightness(0.6) contrast(1.2)' }}
      >
        <source src="https://cdn.pixabay.com/video/2020/05/11/38641-419077112_large.mp4" type="video/mp4" />
        {/* Nota: Reemplaza esta URL con tu video corporativo local o HD */}
      </video>

      {/* OVERLAY DEGRADADO PARA MEJORAR LECTURA */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(to bottom, rgba(10, 15, 5, 0.6) 0%, rgba(15, 20, 5, 0.8) 100%)',
          backdropFilter: 'blur(1px)' // sutil
        }}
      />

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
        <img
          src="/logo_instituto.png"
          alt="SIHR Logo"
          className="w-[600px] h-[600px] object-contain select-none opacity-40 mix-blend-luminosity"
        />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-24 text-center mt-10">
        
        <div className="inline-flex items-center justify-center gap-4 mb-6 animate-pulse">
          <div className="h-px w-20 bg-gradient-to-r from-transparent to-[#d4af37]" />
          <span className="text-sm font-bold tracking-[0.3em] uppercase text-[#d4af37]">
            {t('hero.international') || 'INTERNATIONAL INSTITUTE'}
          </span>
          <div className="h-px w-20 bg-gradient-to-l from-transparent to-[#d4af37]" />
        </div>
        
        <h1
          className="text-5xl md:text-7xl font-black tracking-tight uppercase max-w-5xl leading-tight mb-8"
          style={{ 
            color: '#f9f6e8', 
            textShadow: '0 4px 30px rgba(212, 175, 55, 0.4), 0 2px 4px rgba(0,0,0,0.8)'
          }}
        >
          {t('hero.title_top') || 'SUPREME LEADERSHIP IN HUMAN RIGHTS'}
        </h1>
        
        <h2
          className="text-2xl md:text-3xl font-medium tracking-[0.2em] uppercase mb-10 text-[#d4af37]"
          style={{ textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}
        >
          {t('hero.title_bottom') || 'Empowering The Future'}
        </h2>
        
        <p className="text-gray-300 text-lg md:text-xl max-w-3xl mx-auto leading-relaxed mb-16 font-light drop-shadow-md">
          {t('hero.description') || 'Unite with global leaders, participate in impactful programs, and forge a path of justice and human dignity worldwide.'}
        </p>

        {/* BOTONES DE ACCION MODERNOS */}
        <div className="flex flex-col sm:flex-row items-center gap-6 mb-24">
          <button className="px-10 py-4 bg-gradient-to-r from-[#d4af37] to-[#aa8c2c] text-black font-bold uppercase tracking-widest hover:scale-105 transition-transform duration-300 shadow-[0_0_20px_rgba(212,175,55,0.4)]">
            Explore Courses
          </button>
          <button className="px-8 py-4 border border-[#d4af37] text-[#d4af37] font-bold uppercase tracking-widest hover:bg-[#d4af37] hover:text-black transition-all duration-300 flex items-center gap-3 bg-black/40 backdrop-blur-md">
            <PlayCircle size={20} />
            Watch Institutional Video
          </button>
        </div>

        {/* TARJETAS INFORMATIVAS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl">
          {[
            {
              icon: <Shield size={36} className="text-[#d4af37]" />,
              title: t('hero.card1_title') || 'GLOBAL JUSTICE',
              desc: t('hero.card1_desc') || 'Upholding international standards and laws to ensure fair rights globally.'
            },
            {
              icon: <Globe size={36} className="text-[#d4af37]" />,
              title: t('hero.card2_title') || 'WORLDWIDE IMPACT',
              desc: t('hero.card2_desc') || 'Operating across borders to create a unified framework for humanity.'
            },
            {
              icon: <Award size={36} className="text-[#d4af37]" />,
              title: t('hero.card3_title') || 'EXCELLENCE CERTIFICATION',
              desc: t('hero.card3_desc') || 'Recognized certification for professionals shaping the future.'
            }
          ].map((card) => (
            <div
              key={card.title}
              className="group relative p-10 min-h-[260px] flex flex-col items-center justify-center text-center backdrop-blur-lg overflow-hidden transition-all duration-500 hover:-translate-y-3"
              style={{
                background: 'linear-gradient(145deg, rgba(20,20,20,0.8) 0%, rgba(5,5,5,0.9) 100%)',
                border: '1px solid rgba(212,175,55,0.15)',
                boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
              }}
            >
              {/* Brillo dinámico en hover */}
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-[rgba(212,175,55,0.05)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              
              <div className="mb-6 bg-[#d4af37]/10 p-4 rounded-full border border-[#d4af37]/20 group-hover:scale-110 transition-transform duration-500">
                {card.icon}
              </div>
              <h3 className="text-lg font-bold tracking-[0.15em] uppercase mb-4 text-[#f9f6e8] group-hover:text-[#d4af37] transition-colors">
                {card.title}
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed max-w-[280px]">
                {card.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-20 flex items-center justify-center gap-6 opacity-60">
          <div className="h-px w-32 bg-gradient-to-r from-transparent to-[#d4af37]" />
          <span className="text-xs font-medium tracking-[0.25em] uppercase text-[#d4af37]">
            {t('hero.honor') || 'HONOR • INTEGRITY • JUSTICE'}
          </span>
          <div className="h-px w-32 bg-gradient-to-l from-transparent to-[#d4af37]" />
        </div>
      </div>
    </main>
  );
}
