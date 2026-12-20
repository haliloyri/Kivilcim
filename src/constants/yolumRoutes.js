// Yolum career routes. There is no route service yet, so this local adapter
// builds each route from the catalogue: the first ROUTE_SIZE stories of the
// listed subcategories (raw `cat` names), in catalogue order. Replace `cats`
// and ROUTE_SIZE with curated story lists once a route service exists.
export const ROUTE_SIZE = 7;

export const YOLUM_ROUTES = Object.freeze([
  { id: 'lead', icon: 'Users', cats: ['Liderlik', 'Yönetim', 'Strateji'] },
  { id: 'decision', icon: 'Compass', cats: ['Düşünme', 'Psikoloji', 'Nörobilim'] },
  { id: 'talk', icon: 'MessagesSquare', cats: ['İletişim', 'İlişkiler', 'Müzakere'] },
  { id: 'create', icon: 'Lightbulb', cats: ['Yaratıcılık', 'Tasarım'] },
]);

export const getYolumRoute = (id) => YOLUM_ROUTES.find((route) => route.id === id) || null;
