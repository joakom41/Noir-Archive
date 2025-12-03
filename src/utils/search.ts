/**
 * Search utilities for product filtering
 */

export interface Product {
  id: number;
  name: string;
  description?: string;
  category?: string;
  price: number;
  slug: string;
  images?: string[];
  colors?: string[];
  sizes?: string[];
}

/**
 * Normalize text for searching (remove accents, lowercase)
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Check if query matches text (fuzzy matching)
 */
export function fuzzyMatch(text: string, query: string): boolean {
  const normalizedText = normalizeText(text);
  const normalizedQuery = normalizeText(query);
  
  // Exact match
  if (normalizedText.includes(normalizedQuery)) {
    return true;
  }
  
  // Word-by-word match
  const queryWords = normalizedQuery.split(" ");
  return queryWords.every(word => normalizedText.includes(word));
}

/**
 * Search products by query
 */
export function searchProducts(products: Product[], query: string): Product[] {
  if (!query || query.trim() === "") {
    return products;
  }

  const normalizedQuery = normalizeText(query.trim());

  return products.filter(product => {
    // Search in name
    if (fuzzyMatch(product.name, normalizedQuery)) {
      return true;
    }

    // Search in description
    if (product.description && fuzzyMatch(product.description, normalizedQuery)) {
      return true;
    }

    // Search in category
    if (product.category && fuzzyMatch(product.category, normalizedQuery)) {
      return true;
    }

    return false;
  });
}

/**
 * Get search suggestions based on partial query
 */
export function getSearchSuggestions(
  products: Product[],
  query: string,
  limit: number = 5
): string[] {
  if (!query || query.trim() === "") {
    return [];
  }

  const normalizedQuery = normalizeText(query.trim());
  const suggestions = new Set<string>();

  products.forEach(product => {
    // Add product name if it matches
    if (fuzzyMatch(product.name, normalizedQuery)) {
      suggestions.add(product.name);
    }

    // Add category if it matches
    if (product.category && fuzzyMatch(product.category, normalizedQuery)) {
      suggestions.add(product.category);
    }
  });

  return Array.from(suggestions).slice(0, limit);
}

/**
 * Highlight matching text in a string
 */
export function highlightMatch(text: string, query: string): string {
  if (!query || query.trim() === "") {
    return text;
  }

  const normalizedQuery = normalizeText(query.trim());
  const normalizedText = normalizeText(text);
  
  const index = normalizedText.indexOf(normalizedQuery);
  
  if (index === -1) {
    return text;
  }

  const before = text.substring(0, index);
  const match = text.substring(index, index + query.length);
  const after = text.substring(index + query.length);

  return `${before}<mark class="bg-white/20 text-white">${match}</mark>${after}`;
}
