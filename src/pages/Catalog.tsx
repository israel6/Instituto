import { useState, useMemo, useEffect } from 'react';
import { Search, SlidersHorizontal, X, BookOpen, GraduationCap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import CourseCard from '../components/CourseCard';
import { courseService } from '../services/course.service';
import './Catalog.css';

type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'rating' | 'free';

export default function Catalog() {
  const { state } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todas');
  const [sort, setSort] = useState<SortOption>('popular');

  const [apiCourses, setApiCourses] = useState<any[]>([]);

  useEffect(() => {
    courseService.getCatalog()
      .then(res => {
        const data = res.data?.data?.content || res.data?.content || res.data?.data || res.data || [];
        if (Array.isArray(data)) {
          // Curated colors for cards that come from the API without a bgColor
          const PALETTE = ['#6366f1', '#3b82f6', '#10b981', '#f97316', '#ec4899', '#8b5cf6', '#14b8a6', '#eab308'];

          const mapped = data.map((c: any, index: number) => ({
            id: c.id,
            title: c.title || 'Sin título',
            description: c.description || '',
            price: c.price ?? 0,
            originalPrice: c.originalPrice ?? c.price ?? 0,
            students: c.currentEnrolledStudents ?? c.enrolledStudents ?? 0,
            instructor: c.instructor || 'SIHR Institute',
            rating: c.rating ?? 5,
            totalDuration: c.estimatedDuration || c.totalDuration || 'Por definir',
            // category: c.category || 'General',
            emoji: c.emoji || '📚',
            imageUrl: c.courseMetadata?.imageUrl || c.courseMetadata?.image || c.imageUrl || c.image || null,
            bgColor: c.bgColor || PALETTE[index % PALETTE.length],
            tags: c.tags || [],
            // level: c.level || 'Intermedio',
            // certificate: c.certificate ?? true,
            language: c.language || 'Español',
            modules: c.modules || [],
          }));
          setApiCourses(mapped);
        }
      })
      .catch(err => console.error("Error loading catalog", err));
  }, []);

  const baseCourses = apiCourses.length > 0 ? apiCourses : state.courses;

  const categories = useMemo(() => {
    const cats = new Set<string>();
    baseCourses.forEach(c => cats.add(c.category || 'General'));
    return ['Todas', ...Array.from(cats)];
  }, [baseCourses]);

  const filtered = useMemo(() => {
    let list = [...baseCourses];
    if (category !== 'Todas') list = list.filter(c => c.category === category);
    if (search) list = list.filter(c =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.instructor.toLowerCase().includes(search.toLowerCase()) ||
      (c.tags || []).some((t: string) => t.toLowerCase().includes(search.toLowerCase()))
    );
    switch (sort) {
      case 'price-asc': list.sort((a, b) => a.price - b.price); break;
      case 'price-desc': list.sort((a, b) => b.price - a.price); break;
      case 'rating': list.sort((a, b) => b.rating - a.rating); break;
      case 'free': list.sort((a, b) => a.price - b.price); break;
      default: list.sort((a, b) => b.students - a.students);
    }
    return list;
  }, [search, category, sort, baseCourses]);

  return (
    <div className="catalog" style={{ background: 'linear-gradient(135deg, #2a3a10 0%, #1a2a08 100%)', minHeight: '100vh' }}>
      {/* ── Hero header ─── */}
      <div className="catalog-header" style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(200,169,74,0.1)', padding: '60px 0' }}>
        <div className="container">
          <div className="catalog-header-content text-center mb-10">
            <div className="catalog-header-icon mb-6 flex justify-center">
              <div className="p-4 bg-amber-500/10 rounded-full border border-amber-500/20 shadow-[0_0_20px_rgba(200,169,74,0.15)]">
                <GraduationCap size={48} className="text-amber-500" />
              </div>
            </div>
            <h1 className="catalog-title font-display" style={{ color: '#fff', fontSize: '3rem', textTransform: 'uppercase', letterSpacing: '0.15em', fontWeight: '900', marginBottom: '1rem', textShadow: '0 0 20px rgba(0,0,0,0.5)' }}>Catálogo de Cursos</h1>
            <p className="catalog-subtitle uppercase tracking-[0.3em] font-bold" style={{ color: 'rgba(255,255,255,0.6)', fontSize: '10px' }}>
              Descubre <strong className="text-amber-500" style={{ color: '#c8a94a' }}>{baseCourses.length}</strong> programas de certificación internacional de alta especialización
            </p>
          </div>

          {/* Search */}
          {/* <div className="max-w-2xl mx-auto relative px-4 text-center">
            <div className="relative group" style={{ maxWidth: '600px', margin: '0 auto' }}>
              <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500/50 group-focus-within:text-amber-500 transition-colors" />
              <input
                type="text"
                className="w-full bg-black/40 border border-amber-500/20 p-5 pl-14 text-stone-100 text-sm focus:border-amber-500 outline-none transition-all rounded-sm backdrop-blur-md"
                style={{ letterSpacing: '0.05em' }}
                placeholder="BUSCAR CURSOS, INSTRUCTORES, TEMAS..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              {search && (
                <button
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-500 hover:text-white transition-colors"
                  onClick={() => setSearch('')}
                >
                  <X size={20} />
                </button>
              )}
            </div>
          </div>  */}
        </div>
      </div>

      <div className="container catalog-body" style={{ padding: '40px 1rem' }}>
        {/* Filters */}
        {/* <div className="catalog-filters mb-12 flex justify-center">
          <div className="filter-categories flex flex-wrap justify-center gap-3 p-2 bg-black/30 backdrop-blur-md border border-white/5 rounded-sm">
            {categories.map(cat => (
              <button
                key={cat}
                className={`px-6 py-2.5 text-[10px] font-bold tracking-[0.2em] uppercase transition-all duration-300 ${category === cat ? 'bg-amber-600/20 text-amber-500 border border-amber-500/50' : 'text-stone-500 hover:text-stone-200 hover:bg-white/5 border border-transparent'}`}
                style={{ borderRadius: '2px' }}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div> */}

        {/* Results count */}
        <div className="catalog-count-row flex items-center justify-center gap-3 mb-10 opacity-60">
          <BookOpen size={16} className="text-amber-500/70" />
          <p className="catalog-count uppercase text-[10px] font-bold tracking-[0.3em] text-stone-400">
            {filtered.length} {filtered.length === 1 ? 'curso encontrado' : 'cursos encontrados'}
          </p>
        </div>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="catalog-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="no-results text-center py-20 bg-black/20 backdrop-blur-md border border-white/5 rounded-sm">
            <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</p>
            <h3 className="text-xl font-black text-white uppercase tracking-widest mb-4">No se han encontrado registros</h3>
            <p className="text-stone-500 italic text-sm mb-10">Pruebe con otros parámetros tácticos de búsqueda</p>
            <button
              className="px-8 py-3 text-[10px] font-bold tracking-[0.3em] uppercase border border-amber-500/30 text-amber-500 hover:bg-amber-500/10 transition-all"
              onClick={() => { setSearch(''); setCategory('Todas'); }}
            >
              Restablecer Filtros
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
