export type Product = { id: string; slug: string; name: string; price: number; image: string; images: string[]; description: string; sizes: string[]; colors: string[]; stock: Record<string, number>; sizeGuide: Record<string, { pecho: number; largo: number }>; reviews: { author: string; rating: number; comment: string }[]; measurements?: string; category?: string };
export const products: Product[] = [
  {
    id: 'prd1',
    slug: 'campera-adidas-originals',
    name: 'Campera Adidas Originals',
    price: 49.99,
    image: '/img/campera-adidas/01.jpg',
    images: [
      '/img/campera-adidas/01.jpg',
      '/img/campera-adidas/02.jpg',
      '/img/campera-adidas/03.jpg',
      '/img/campera-adidas/04.jpg'
    ],
    description: 'Campera negra con las 3 tiras en mangas. Cierre frontal, bolsillos laterales y cuello acanalado.',
    sizes: ['S', 'M', 'L'],
    colors: ['Negro'],
    stock: { 'S|Negro': 2, 'M|Negro': 4, 'L|Negro': 1 },
    sizeGuide: { S: { pecho: 50, largo: 66 }, M: { pecho: 54, largo: 69 }, L: { pecho: 58, largo: 72 } },
    reviews: [
      { author: 'María', rating: 5, comment: 'Queda muy bien y es cómoda.' },
      { author: 'Jorge', rating: 4, comment: 'El talle M me ajustó perfecto, buen material.' }
    ],
    measurements: 'Largo 63 x 52 Ancho',
    category: 'nuevos'
  }
];