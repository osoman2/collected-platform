export function Footer() {
  return (
    <footer className="bg-white border-t border-neutral-200 mt-16">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <img src="/isotipo.svg" alt="Collected Capital" className="w-6 h-6" />
              <h3 className="font-semibold text-black">Collected Capital</h3>
            </div>
            <p className="text-sm text-neutral-600">Financial Intelligence Platform</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-sm text-black">Producto</h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <a href="#" className="hover:text-black transition-colors">
                  Dashboard
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-black transition-colors">
                  Análisis IA
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-black transition-colors">
                  Reportes
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-sm text-black">Empresa</h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <a href="#" className="hover:text-black transition-colors">
                  Acerca de
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-black transition-colors">
                  Blog
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-black transition-colors">
                  Contacto
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-sm text-black">Legal</h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <a href="#" className="hover:text-black transition-colors">
                  Privacidad
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-black transition-colors">
                  Términos
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-black transition-colors">
                  Seguridad
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-neutral-200 pt-6 text-center text-sm text-neutral-600">
          <p>© Collected Capital 2025 — Financial Intelligence Portal</p>
        </div>
      </div>
    </footer>
  )
}
