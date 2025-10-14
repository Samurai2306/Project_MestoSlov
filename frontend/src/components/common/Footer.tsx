import { Map } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <Map className="w-8 h-8 text-primary-500" />
              <span className="text-xl font-bold text-white">МестоСлов</span>
            </div>
            <p className="text-gray-400 mb-4">
              Откройте для себя Россию через аутентичные истории местных жителей.
              Аудиоэкскурсии с геолокацией для независимых путешествий.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Навигация</h3>
            <ul className="space-y-2">
              <li>
                <a href="/routes" className="hover:text-white transition">
                  Маршруты
                </a>
              </li>
              <li>
                <a href="/about" className="hover:text-white transition">
                  О проекте
                </a>
              </li>
              <li>
                <a href="/how-it-works" className="hover:text-white transition">
                  Как это работает
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">Контакты</h3>
            <ul className="space-y-2">
              <li>
                <a href="mailto:hello@mestoslov.ru" className="hover:text-white transition">
                  hello@mestoslov.ru
                </a>
              </li>
              <li>
                <a href="https://t.me/mestoslov" className="hover:text-white transition">
                  Telegram
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} МестоСлов. Все права защищены.</p>
        </div>
      </div>
    </footer>
  );
}

