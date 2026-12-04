import type { CatalogCategory } from '../hooks/use-catalog';

export function CategoryFilter({ value, categories, onChange }: { value: string; categories: CatalogCategory[]; onChange: (value: string) => void }) {
  const options = [{ slug: 'Todo', nombre: 'Todo' }, ...categories.map(category => ({ slug: category.nombre, nombre: category.nombre }))];
  return (
    <div className="category-row" role="group" aria-label="Filtrar productos por categoría">
      {options.map(category => (
        <button
          key={category.slug}
          type="button"
          className={`category ${value === category.slug ? 'active' : ''}`}
          aria-pressed={value === category.slug}
          onClick={() => onChange(category.slug)}
        >
          {category.nombre}
        </button>
      ))}
    </div>
  );
}
