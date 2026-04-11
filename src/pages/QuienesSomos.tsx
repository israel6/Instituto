import './QuienesSomos.css';

export default function QuienesSomos() {
  return (
    <div className="quienes-page">
      <div className="quienes-hero">
        <div className="container">
          <div className="badge badge-accent">SOBRE NOSOTROS</div>
          <h1 className="quienes-title font-display">
            Comisión Latinoamericana de <span className="text-primary">Derechos Humanos</span>
          </h1>
          <p className="quienes-subtitle">CLDHU — Reconocida oficialmente desde 2018</p>
        </div>
      </div>

      <div className="container quienes-body">
        <div className="quienes-card">
          <div className="quienes-badge-row">
            <span className="quienes-badge">Acuerdo Ministerial No. MJDHC–CGAJ–2018–0053-A</span>
            <span className="quienes-badge">Registro Oficial No. 227 · 23 de abril de 2018</span>
          </div>

          <p className="quienes-text">
            Desde su reconocimiento oficial en 2018, la <strong>Comisión Latinoamericana de Derechos Humanos (CLDHU)</strong> ha asumido el firme compromiso de promover y defender los derechos fundamentales de las personas en nuestra región. Nuestra labor se fundamenta en el respeto a la dignidad humana, la promoción de la participación democrática y el fortalecimiento de acciones humanitarias que contribuyan a construir sociedades más justas, solidarias e inclusivas.
          </p>

          <p className="quienes-text">
            La CLDHU nació con la convicción de que los derechos humanos deben ser un pilar esencial para el desarrollo de nuestras naciones. A través del trabajo conjunto con organizaciones sociales, líderes comunitarios, profesionales y voluntarios, impulsamos iniciativas orientadas a la protección de los sectores más vulnerables, la educación en derechos humanos y la construcción de una cultura de paz en América Latina.
          </p>

          <div className="quienes-stats">
            <div className="quienes-stat">
              <span className="quienes-stat-value">17+</span>
              <span className="quienes-stat-label">Sedes en América Latina y el Caribe</span>
            </div>
            <div className="quienes-stat">
              <span className="quienes-stat-value">3</span>
              <span className="quienes-stat-label">Continentes con representación</span>
            </div>
            <div className="quienes-stat">
              <span className="quienes-stat-value">2018</span>
              <span className="quienes-stat-label">Año de reconocimiento oficial</span>
            </div>
          </div>

          <p className="quienes-text">
            Con el paso de los años, nuestra organización ha logrado consolidar una presencia internacional significativa. Actualmente contamos con más de 17 sedes en América Latina y el Caribe, además de representaciones en Europa, Oriente Medio y África, lo que nos permite fortalecer redes de cooperación internacional y ampliar el alcance de nuestras acciones en favor de la justicia social, la protección de los derechos fundamentales y el desarrollo humano.
          </p>

          <p className="quienes-text">
            Continuaremos trabajando con firmeza, independencia y responsabilidad, fortaleciendo los valores democráticos, promoviendo la solidaridad entre los pueblos y contribuyendo a la construcción de un futuro donde la dignidad humana, la libertad y la justicia sean principios inquebrantables para todas las personas.
          </p>

          <div className="quienes-firma">
            <img src="/logo3.png" alt="SIHR Logo" className="quienes-firma-logo" />
            <div>
              <p className="quienes-firma-cargo">Director General para América Latina y el Caribe</p>
              <p className="quienes-firma-cargo">Comandante General del Cuerpo de Paz</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
